# GymLog API · Aliyun China Deployment Guide

> Deploy the backend API to an Aliyun server (Hangzhou 121.41.166.31), serving `https://api.gymlog.cn` externally.

---

## 📋 Deployment Checklist Overview

```
Preparation Stage (local)
  ├─ ✅ Aliyun account enterprise real-name verification (done)
  ├─ ⏳ Domain gymlog.cn ownership transfer (under review)
  └─ ⏳ ICP filing (starts after domain transfer)

Server Preparation (can be done before filing)
  ├─ 1. SSH into the server, install Docker
  ├─ 2. Create Aliyun OSS Bucket + RAM sub-user
  ├─ 3. Create DirectMail domain + SMTP password
  └─ 4. clone the project code to /opt/gymlog

Going Live (after filing approval)
  ├─ 5. Point domain api.gymlog.cn to 121.41.166.31
  ├─ 6. Fill in .env.production
  ├─ 7. Run deploy.sh
  └─ 8. Run init-ssl.sh
```

---

## 🛠 Server Initialization (one-time)

### 1. SSH Login
```bash
ssh ubuntu@121.41.166.31
```

### 2. Install Docker + Compose
```bash
# Install Docker (Aliyun script, avoids pulling overseas images)
curl -fsSL https://get.docker.com | sudo sh -s -- --mirror Aliyun

# Add the ubuntu user to the docker group (avoid sudo every time)
sudo usermod -aG docker ubuntu
# Re-login to take effect
exit && ssh ubuntu@121.41.166.31

# Verify
docker --version
docker compose version
```

### 3. Configure Docker China Mirror Source (much faster building / pulling images)
```bash
sudo mkdir -p /etc/docker
sudo tee /etc/docker/daemon.json <<'EOF'
{
  "registry-mirrors": [
    "https://docker.1ms.run",
    "https://docker.m.daocloud.io",
    "https://dockerhub.icu"
  ],
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
EOF
sudo systemctl restart docker
```

### 4. Create Project Directory + upload code
The repo is **private**, so the server cannot `git clone/pull` it without a deploy
key. Code is shipped by packaging it locally and uploading the archive (see
"Deploy a New Version" below for the exact commands).
```bash
sudo mkdir -p /opt/gymlog
sudo chown ubuntu:ubuntu /opt/gymlog
# then upload + extract the tarball into /opt/gymlog (see below)
```

### 5. Create Aliyun OSS Bucket (China file storage)
1. Console → Object Storage OSS → Create Bucket
2. Configuration:
   - Bucket name: `gymlog-cn`
   - Region: **East China 1 (Hangzhou)** (same zone as the server, internal traffic is free)
   - Read/write permission: **Public Read**
   - Versioning: enabled (prevents accidental deletion)
3. Console → RAM Access Control → Users → Create User
   - Username: `gymlog-api-oss`
   - Access method: check "OpenAPI Access"
   - After creation, **save the AccessKey ID + Secret** (you can never see it again once the page is closed)
   - Authorize this user: attach the `AliyunOSSFullAccess` policy (can also be scoped more granularly to just the `gymlog-cn` bucket)

### 6. Create Aliyun DirectMail (China email service)
1. Console → DirectMail → Domain Management → Add domain `gymlog.cn`
2. Follow the prompts to add TXT/MX records in Aliyun DNS (verify domain ownership)
3. Domain verification passed → Console → Sender Addresses → Create:
   - Sender address: `noreply@gymlog.cn`
   - Domain: `gymlog.cn`
   - **Save the SMTP password**
4. Note: Aliyun DirectMail offers 200 emails/day free, ¥1 per 10,000 emails beyond that

---

## 🚀 Going-Live Process

### Step 1: Domain Resolution (after filing approval)
Aliyun DNS Console → `gymlog.cn` → Add record:
| Host Record | Type | Value | TTL |
|---|---|---|---|
| `api` | A | `121.41.166.31` | 600 |

> Use `dig api.gymlog.cn` or https://www.ipaddress.com/dns-lookup/ to verify whether it has taken effect after 5-10 minutes

### Step 2: Fill in Environment Variables
```bash
cd /opt/gymlog/apps/api/deploy/aliyun
cp .env.production.example .env.production
nano .env.production
```

Values to fill in:
- `POSTGRES_PASSWORD` — generate with `openssl rand -base64 24`
- `JWT_SECRET` — generate with `openssl rand -hex 32`
- `ALIYUN_OSS_ACCESS_KEY_ID` / `ALIYUN_OSS_ACCESS_KEY_SECRET` — the pair from the RAM sub-user
- `MAIL_USER` / `MAIL_PASS` — `noreply@gymlog.cn` + the DirectMail SMTP password
- `COMPANY_NAME` — the full company name from the business license
- `ICP_NUMBER` — the filing number (fill in after the filing comes through)

```bash
chmod 600 .env.production    # Important! Prevents other users from reading the secrets
```

### Step 3: First Deployment
```bash
cd /opt/gymlog/apps/api/deploy/aliyun
bash scripts/deploy.sh
```

The script will:
1. Check the environment
2. Build the API image (about 3-5 minutes the first time)
3. Start Postgres + wait until healthy
4. Start the API (automatically runs prisma migrate deploy)
5. Start nginx (HTTP-only, for SSL application)
6. Health check

When done, `curl http://121.41.166.31/health` should return 200.

### Step 4: Apply for SSL Certificate + Switch to HTTPS
```bash
bash scripts/init-ssl.sh
```

The script will:
1. Verify domain resolution
2. Verify port 80 is reachable
3. Apply for the certificate using Let's Encrypt
4. Switch nginx to the HTTPS configuration
5. Reload nginx
6. Set up an auto-renewal cron at 3 AM every Monday

When done, `curl https://api.gymlog.cn/health` should return 200.

### Step 5: Create the Admin Account
```bash
docker compose -f docker-compose.production.yml exec api npx tsx scripts/init-admin.ts
```

---

## 🔄 Routine Operations

### Deploy a New Version (package locally, upload, rebuild)
The repo is private, so the server pulls nothing — ship the code as a tarball.

**On your local machine** (in the repo root):
```bash
# clean, slim archive of just what the API build needs (~450KB, no node_modules/.git/.env)
git archive --format=tar.gz -o gymlog-cn.tar.gz HEAD -- \
  package.json package-lock.json .dockerignore apps/api apps/web/package.json
scp gymlog-cn.tar.gz ubuntu@121.41.166.31:/tmp/
```

**On the server:**
```bash
# extract over the project (does NOT touch .env.production / backups / logs)
tar xzf /tmp/gymlog-cn.tar.gz -C /opt/gymlog

cd /opt/gymlog/apps/api/deploy/aliyun
# back up the DB first (update.sh's backup step, run standalone)
docker compose -f docker-compose.production.yml exec -T postgres \
    sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "backups/db_$(date +%Y%m%d_%H%M%S).sql.gz"
# rebuild + rolling restart the API
docker compose -f docker-compose.production.yml build api
docker compose -f docker-compose.production.yml up -d --no-deps api
```

> `scripts/update.sh` is the git-pull flow and only works if the server is later
> given a GitHub deploy key. Until then, use the tarball method above.

### Rebuild the Content Library (fresh seed + upload Lottie to OSS)
> ⚠️ This **wipes** the database and reloads it from the committed content
> (68 exercises / 9 plans / strict AI set), uploads the Lottie animations to OSS,
> and recreates the admin + app-review accounts (app-review in Chinese). Only run
> when the data is disposable.

```bash
cd /opt/gymlog/apps/api/deploy/aliyun
# one-off provisioning container (target: builder, has tsx/scripts/content)
docker compose -f docker-compose.production.yml --profile tools run --rm provision
# restart the API so it picks up the rebuilt schema/data cleanly
docker compose -f docker-compose.production.yml up -d --no-deps api
```
The provisioning container reads `.env.production` (so `STORAGE_PROVIDER=aliyun-oss`
and the OSS keys apply), runs the full fresh-setup pipeline against the internal
Postgres, then rewrites every `lottieUrl` to an absolute OSS URL.

### Roll Back to the Previous Version
Re-upload a tarball built from an older commit and rebuild, or restore the DB
backup taken before the deploy:
```bash
cd /opt/gymlog/apps/api/deploy/aliyun
gunzip -c backups/db_<timestamp>.sql.gz | \
    docker compose -f docker-compose.production.yml exec -T postgres psql -U gymlog gymlog
docker compose -f docker-compose.production.yml up -d --no-deps api
```

### View Logs
```bash
cd /opt/gymlog/apps/api/deploy/aliyun

# All
docker compose -f docker-compose.production.yml logs -f

# A single service
docker compose -f docker-compose.production.yml logs -f api
docker compose -f docker-compose.production.yml logs -f nginx
docker compose -f docker-compose.production.yml logs -f postgres
```

### Back Up the Database (manual)
```bash
cd /opt/gymlog/apps/api/deploy/aliyun
docker compose -f docker-compose.production.yml exec postgres \
    pg_dump -U gymlog gymlog | gzip > "backups/manual_$(date +%Y%m%d_%H%M%S).sql.gz"
```

> Note: `update.sh` automatically backs up each time and keeps the most recent 14

### Restore the Database (emergency)
```bash
cd /opt/gymlog/apps/api/deploy/aliyun
gunzip -c backups/db_xxxxx.sql.gz | \
    docker compose -f docker-compose.production.yml exec -T postgres \
    psql -U gymlog gymlog
```

### Enter the Database psql
```bash
docker compose -f docker-compose.production.yml exec postgres psql -U gymlog
```

---

## 🛡 Security Checklist

After deployment, you **must** do the following:

- [ ] `chmod 600 .env.production` — prevents other users from reading the secrets
- [ ] Aliyun Console → Security Group → only allow: 22 (SSH), 80 (HTTP), 443 (HTTPS); **close 5432** (the database must not be exposed to the public internet)
- [ ] Switch SSH to key-based login and disable password login (`PasswordAuthentication no` in `/etc/ssh/sshd_config`)
- [ ] `ufw enable` to enable the host firewall (whitelist 22/80/443)
- [ ] Regularly update system patches: `sudo apt update && sudo apt upgrade -y`
- [ ] Check the certificate expiration time: `docker compose ... run --rm certbot certificates`

---

## 📊 Directory Structure

```
apps/api/deploy/aliyun/
├── README.md                        ← This document
├── Dockerfile.production            ← Multi-stage build image
├── docker-compose.production.yml    ← Service orchestration
├── .env.production.example          ← Environment variable template
├── .env.production                  ← ❌ Actual production values (not committed to git)
├── nginx/
│   ├── nginx.conf                   ← nginx main config
│   └── conf.d/
│       ├── http-only.conf           ← HTTP-only (before SSL application)
│       └── https.conf.disabled      ← HTTPS (enabled after SSL application)
├── scripts/
│   ├── deploy.sh                    ← First deployment
│   ├── update.sh                    ← Rolling update (includes database backup)
│   └── init-ssl.sh                  ← Let's Encrypt certificate application / renewal
├── backups/                         ← Database backups (auto-generated)
└── logs/                            ← Application / nginx logs (auto-generated)
```

---

## 🐛 Common Errors

### `prisma migrate deploy` reports schema drift
```bash
docker compose ... exec api npx prisma migrate status
# If there are uncommitted migrations, compare with the dev environment and run manually:
docker compose ... exec api npx prisma migrate resolve --applied <name>
```

### nginx reports `host not found in upstream "api"`
- The API container didn't start, check: `docker compose ... ps`
- The API health check failed, view the logs: `docker compose ... logs api`

### SSL application fails `urn:ietf:params:acme:error:dns`
- The domain A record hasn't taken effect yet, wait 5-10 minutes
- DNS cache: `dig +trace api.gymlog.cn` forces a re-lookup

### SSL application fails `Connection refused on port 80`
- The Aliyun security group hasn't allowed port 80
- nginx isn't running: `docker compose ... ps nginx`
- The server host firewall (ufw / firewalld) is blocking 80

### API startup reports `cannot find module '@prisma/client'`
- `prisma generate` didn't run successfully during the image build
- Rebuild: `docker compose ... build --no-cache api`

### Image upload fails
- Check `STORAGE_PROVIDER=aliyun-oss`
- Check the RAM sub-user's OSS permissions
- Look at the specific error message in the API logs

---

## 📞 Emergency Contacts

- Aliyun ticket: Console top-right "Ticket" → submit a ticket (usually replied within 1 hour)
- Let's Encrypt status: https://letsencrypt.status.io/
- Project GitHub: https://github.com/ellawang1001/rehab-app
