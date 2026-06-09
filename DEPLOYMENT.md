# Rehab/Exercise Application - Complete Plan

## Project Background

Develop a web application that provides two core features: post-operative rehabilitation and fitness training. The system has two user roles:
- **Administrator**: Maintains the exercise library and rehab plan templates, and views data reports
- **Regular User**: Registers and logs in, creates surgery/training plans, checks in for training, and views personal reports

---

## Free Deployment Plan

### Fully Free Combination Plan

| Component | Recommended Service | Free Quota | Limitations |
|------|----------|----------|------|
| **Frontend Hosting** | Vercel / Netlify | Unlimited | 100GB/month bandwidth, sufficient for personal use |
| **Backend Hosting** | Railway | $5 trial credit | Paid after ~$5, or switch to another free tier |
| **Backend Hosting** | Render | Free tier | CPU sleeps, first request is slow |
| **Database** | Railway PostgreSQL | Included in $5 | Same as above |
| **Database** | Neon | Free 0.5GB | Serverless PostgreSQL |
| **File Storage** | Cloudflare R2 | 10GB/month | $0.015/GB after exceeding |
| **Email Service** | Alibaba Cloud DirectMail | 2000 emails/day | Completely free |
| **Email Service** | SendGrid | 100 emails/day | Lower quota |

---

### Plan A: Vercel + Railway + Cloudflare R2 (Recommended)

**Monthly cost: First month free, then about $5-10/month**

```
┌─────────────┐     ┌─────────────┐
│   Vercel    │     │   Railway   │
│  (Frontend) │     │  (Backend)  │
│    Free     │     │  $5 trial   │
└─────────────┘     └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │  PostgreSQL │
                    │  (Included)  │
                    └─────────────┘

┌─────────────┐     ┌─────────────┐
│ Cloudflare  │     │   Alibaba   │
│     R2      │     │  DirectMail │
│  10GB free  │     │  2000 free  │
└─────────────┘     └─────────────┘
```

**Steps**
1. Deploy frontend on Vercel (bind GitHub for automatic deployment)
2. Deploy backend + database on Railway (migrate before the $5 credit runs out)
3. Use Cloudflare R2 to store user-uploaded files
4. Use Alibaba Cloud DirectMail to send emails

**What to do after the quota runs out?**
- After Railway's $5 runs out, you can:
  - Migrate to Render's free tier (but the CPU will sleep)
  - Migrate to Neon's free database + a stateless backend on Railway/Render
  - Pay $7-15/month to continue using Railway

---

### Plan B: Vercel + Render + Neon (Completely free but limited)

**Monthly cost: $0**

```
┌─────────────┐     ┌─────────────┐
│   Vercel    │     │   Render    │
│  (Frontend) │     │  (Backend)  │
│    Free     │     │  Free tier  │
└─────────────┘     └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │    Neon     │
                    │  PostgreSQL │
                    │  0.5GB free  │
                    └─────────────┘
```

**Render Free Tier Limitations**
- CPU: Shared, lower performance
- Sleep: Sleeps after 15 minutes without requests; the next request waits 30 seconds to wake up
- Suitable for: Testing, demos, very low-frequency use

**Neon Free Tier Limitations**
- Storage: 0.5GB
- Compute: Serverless, billed by usage (sufficient within the free quota)

---

### Plan C: Fully Local Deployment (Development/Intranet testing)

**Monthly cost: $0**

If you just want to develop and test, or use it on an intranet:

```bash
# Run all services locally
docker compose up -d

# Frontend: http://localhost:3000
# Backend: http://localhost:3001
# Database: localhost:5432
```

**Pros**
- Completely free
- Full local control of data
- No need to worry about quotas

**Cons**
- Only accessible locally
- You must maintain the server yourself
- Cannot share with others

---

## Problems and Solutions for the Free Plan

### Problem 1: What to do after Railway's $5 credit runs out?

**Solutions**
1. Migrate to **Neon (free database)** + **Render (free backend)**
2. Split services: Vercel frontend + multi-account Railway backend
3. Pay to upgrade Railway (starting at $7/month)

**Migration Steps (Railway → Neon + Render)**
```bash
# 1. Create a Neon database
# Register at neon.tech → create project → get the connection string

# 2. Export Railway data
pg_dump $RAILWAY_DB_URL > backup.sql

# 3. Import into Neon
psql $NEON_DB_URL < backup.sql

# 4. Update Render environment variables
DATABASE_URL=postgresql://...

# 5. Redeploy
```

---

### Problem 2: What to do after the 10GB file storage runs out?

**Solutions**
1. Clean up unused files (files linked to plans deleted by users)
2. Compress uploaded images/videos
3. Upgrade Cloudflare R2 ($0.015/GB, very cheap)
4. Limit the size and number of files users can upload

**Optimization Suggestions**
```env
# Limit upload size
MAX_UPLOAD_SIZE=5242880  # 5MB

# Automatic image compression
# Use the sharp library to compress on upload

# Video transcoding
# Use ffmpeg to compress videos
```

---

### Problem 3: What to do after the 2000 emails/day runs out?

**Solutions**
1. Lower the reminder frequency (from daily to weekly)
2. Only send critical reminders (3 or 7 consecutive missed check-ins)
3. Add multiple rotating email accounts
4. Upgrade to a paid plan (usually not needed)

**Actual Usage Estimate**
```
Assuming 100 active users:
- Registration confirmation emails: 100 (one-time)
- Password recovery: very rare
- Missed check-in reminders: assuming 10% of users miss, 1 email each = 10/day
- Plan completion congratulations: assuming 2 people complete per day = 2/day

Total: about 12-20/day << 2000
```

---

### Problem 4: Performance issues of the free tier

| Problem | Symptom | Solution |
|------|------|----------|
| Render sleep | First request waits 30 seconds | Use UptimeRobot to ping every 10 minutes |
| Slow database | High query latency | Add Redis caching (Upstash free tier) |
| Bandwidth limit | Slow image loading | Use a CDN (Cloudflare free) |

---

### Problem 5: Data backup

**Backup Strategy for the Free Plan**

```bash
# Railway/Neon database automatic backup
# - Railway: automatic daily backup (paid feature)
# - Neon: requires manual export

# Manual backup script
#!/bin/bash
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql
# Store locally or upload to a GitHub Private Repo
```

**Recommendation**
- Development phase: regular local `pg_dump`
- Production phase: use the paid tier's automatic backups, or build your own backup script

---

## Recommended Roadmap

### Phase 1: Development & Testing ($0/month)
- Local Docker development
- Completely free

### Phase 2: Beta Launch ($0/month, 3-6 months)
- Vercel frontend
- Railway backend ($5 credit)
- Cloudflare R2 storage
- Alibaba Cloud DirectMail

### Phase 3: Official Operation (about ¥50-100/month)
- After Railway's $5 runs out
- Migrate to a cloud server or paid PaaS
- Adjust configuration based on actual user count

---

## Deployment Plans

### Plan One: Docker Compose One-Click Deployment (Recommended for beginners)

**Architecture Diagram**
```
┌─────────────────────────────────────────────────────┐
│              Cloud Server (Ubuntu 22.04)             │
│  ┌───────────────────────────────────────────────┐  │
│  │  Nginx (Reverse Proxy + HTTPS)                 │  │
│  │  :80, :443                                    │  │
│  └───────────────────────────────────────────────┘  │
│           │                    │                    │
│  ┌────────▼───────┐   ┌────────▼───────┐           │
│  │  Frontend      │   │  Backend API   │           │
│  │  (Static files)│   │  (PM2/Node)    │           │
│  │  :3000         │   │  :3001         │           │
│  └────────────────┘   └────────┬───────┘           │
│                                │                    │
│                       ┌────────▼───────┐           │
│                       │  PostgreSQL    │           │
│                       │  :5432         │           │
│                       └────────────────┘           │
│                                                    │
│  ┌────────────────┐   ┌────────────────┐           │
│  │  Email Service │   │  File Storage  │           │
│  │  (External SMTP)│   │  (Local/OSS)   │           │
│  └────────────────┘   └────────────────┘           │
└─────────────────────────────────────────────────────┘
```

**Server Requirements**
| Spec | Requirement |
|------|------|
| CPU | 2 cores or more |
| Memory | 4GB or more |
| Storage | 40GB SSD |
| OS | Ubuntu 22.04 LTS |
| Network | Public IP, ports 80/443 open |

**Deployment Steps**

```bash
# 1. Purchase and configure a server
# Buy an ECS on Alibaba Cloud/Tencent Cloud → choose Ubuntu 22.04 → set up SSH key

# 2. SSH into the server
ssh root@your-server-ip

# 3. Install Docker
curl -fsSL https://get.docker.com | sh
systemctl enable docker
systemctl start docker

# 4. Install Docker Compose
docker compose version  # confirm it is installed

# 5. Clone the project
git clone <your-repo> /opt/rehab-project
cd /opt/rehab-project

# 6. Configure environment variables
cp .env.example .env
nano .env  # edit configuration

# 7. Start services
docker compose up -d

# 8. Run database migrations
docker compose exec api npx prisma migrate deploy

# 9. Create an admin account
docker compose exec api npm run create-admin
```

**docker-compose.yml Example**
```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: rehab
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: rehab_db
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: pg_isready -U rehab
      interval: 10s
      timeout: 5s
      retries: 5

  api:
    build: ./apps/api
    environment:
      DATABASE_URL: postgresql://rehab:${DB_PASSWORD}@db:5432/rehab_db
      JWT_SECRET: ${JWT_SECRET}
      MAIL_HOST: ${MAIL_HOST}
      MAIL_USER: ${MAIL_USER}
      MAIL_PASS: ${MAIL_PASS}
    volumes:
      - uploads:/app/uploads
    depends_on:
      db:
        condition: service_healthy

  web:
    build: ./apps/web
    environment:
      NEXT_PUBLIC_API_URL: ${API_URL}

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - api
      - web

volumes:
  pgdata:
  uploads:
```

**Cost Estimate**
| Item | Cost |
|------|------|
| Cloud server (2-core 4G) | ¥80/month |
| Domain | ¥6/month (¥70/year) |
| Object storage | ¥10-30/month |
| Email service | Free (within 2000 emails/day) |
| **Total** | **about ¥100-120/month** |

---

### Plan Two: Vercel + Railway Cloud Deployment (No ops)

**Architecture Diagram**
```
┌─────────────────┐     ┌─────────────────┐
│    Vercel       │     │    Railway      │
│ (Frontend static)│     │  (Backend API)  │
│   :443 HTTPS    │────▶│   :443 HTTPS    │
│                 │     │                 │
│ - React SPA     │     │ - Express API   │
│ - Tailwind CSS  │     │ - Prisma ORM    │
│ - i18n          │     │ - JWT Auth      │
└─────────────────┘     └────────┬────────┘
                                 │
                          ┌──────▼─────────┐
                          │   PostgreSQL   │
                          │ (Managed DB)   │
                          └────────────────┘

┌─────────────────┐     ┌─────────────────┐
│   Cloudflare    │     │   SendGrid/     │
│      R2         │     │  Alibaba Email  │
│  (File storage) │     │  (Email service)│
└─────────────────┘     └─────────────────┘
```

**Deployment Steps**

#### Deploy Frontend to Vercel

```bash
# 1. Install Vercel CLI globally
npm install -g vercel

# 2. Log in to Vercel
vercel login

# 3. Enter the frontend directory
cd apps/web

# 4. Deploy
vercel --prod
```

**Vercel Configuration (.vercel/project.json)**
```json
{
  "projectId": "prj_xxx",
  "orgId": "team_xxx"
}
```

**Vercel Environment Variables**
```
NEXT_PUBLIC_API_URL=https://your-api-production.up.railway.app
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

#### Deploy Backend to Railway

```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Log in
railway login

# 3. Enter the backend directory
cd apps/api

# 4. Create a project
railway init

# 5. Add PostgreSQL
railway add postgresql

# 6. Set environment variables
railway variables set NODE_ENV=production
railway variables set JWT_SECRET=$(openssl rand -hex 32)
railway variables set MAIL_HOST=smtp.163.com
railway variables set MAIL_PORT=465
railway variables set MAIL_USER=your-email@163.com
railway variables set MAIL_PASS=your-smtp-pass

# 7. Deploy
railway up
```

#### Configure a Custom Domain

```bash
# Railway domain
railway domains add api.your-domain.com

# Configure the Vercel domain in the Vercel console
```

**Cost Estimate**
| Item | Free Quota | Paid Price |
|------|----------|----------|
| Vercel | 100GB bandwidth/month | $20/month (Pro) |
| Railway | $5 trial | $7-15/month (by usage) |
| Cloudflare R2 | 10GB/month | $0.015/GB |
| Domain | - | $12/year |
| **Total** | **$5 first month, then about $20-40/month** |

---

### Plan Three: GitHub Actions CI/CD + Self-Hosted Server

**Workflow**
```
Developer pushes code
      │
      ▼
┌─────────────────┐
│  GitHub Actions │
│   CI/CD Pipeline │
└────────┬────────┘
         │
    ┌────┴────┐
    ▼         ▼
┌─────────┐ ┌─────────┐
│Build image│ │Run tests│
└────┬────┘ └─────────┘
     │
     ▼
┌─────────────────┐
│ Push Docker Hub │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Server pulls image│
│ Auto-restart svc │
└─────────────────┘
```

**.github/workflows/deploy.yml**
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Build Docker image
        run: docker build -t rehab-api ./apps/api

      - name: Run tests
        run: npm test

      - name: Deploy to server
        uses: appleboy/ssh-action@master
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SSH_KEY }}
          script: |
            cd /opt/rehab-project
            docker compose pull
            docker compose up -d
            docker system prune -f
```

---

## Development Environment Configuration

### Local Development Startup

```bash
# 1. Clone the project
git clone <your-repo>
cd rehab-project

# 2. Install dependencies
npm install
# or
pnpm install

# 3. Configure environment variables
cp .env.example .env
# Edit the .env file

# 4. Start the development server
npm run dev
# or
pnpm dev

# 5. Access the application
# Frontend: http://localhost:3000
# Backend: http://localhost:3001/api
```

### .env.example

```env
# Database
DATABASE_URL=postgresql://rehab:password@localhost:5432/rehab_db
# or SQLite
# DATABASE_URL=file:./dev.db

# JWT configuration
JWT_SECRET=your-development-jwt-secret-change-in-prod
JWT_EXPIRES_IN=7d

# Email service
MAIL_HOST=smtp.163.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your-email@163.com
MAIL_PASS=your-smtp-password
MAIL_FROM=noreply@your-domain.com

# Application configuration
NODE_ENV=development
API_URL=http://localhost:3001
FRONTEND_URL=http://localhost:3000

# File storage
UPLOAD_DIR=./uploads
MAX_UPLOAD_SIZE=10485760

# Scheduled tasks
CHECKIN_REMINDER_CRON=0 9 * * *
```

---

## File Storage Plan

### Development Environment
- Local filesystem storage
- Path: `./uploads/`
- Categories: `/images`, `/videos`, `/avatars`

### Production Environment

| Plan | Pros | Cons | Cost |
|------|------|------|------|
| **Local storage** | Simple, no extra cost | Poor scalability, troublesome backups | Included in the server |
| **Alibaba Cloud OSS** | Stable, CDN acceleration | Requires extra configuration | ¥20-50/month |
| **Cloudflare R2** | No egress traffic fee, S3-compatible | Slower access from within China | 10GB free |
| **AWS S3** | Most mature globally | High egress traffic fee | $0.023/GB |

**Recommendation: Use local storage initially, migrate to OSS/R2 as users grow**

---

## Complete Feature List

### Administrator Features

| Module | Feature Points |
|------|--------|
| Exercise library management | CRUD exercises, upload media files, multilingual entry |
| Rehab phase management | Define rehab phases, configure precautions |
| Rehab plan templates | Create templates, configure exercises per phase |
| Training plan templates | Create templates, configure weekly training |
| User management | View user list, disable/enable accounts |
| Data reports | User statistics, check-in rate, completion rate charts |

### Regular User Features

| Module | Feature Points |
|------|--------|
| Account management | Email registration, login, password recovery, language preference |
| Surgery records | Create/edit surgery info |
| Rehab plan | Generate plan based on surgery, daily check-in, custom adjustments |
| Training plan | Create plan from template, daily check-in, custom adjustments |
| Learning center | Browse exercise library, watch instructional videos (no login required) |
| Personal reports | Check-in history, completion rate, progress curve |
| Notifications | Email reminders, plan completion congratulations |

---

## Database ER Diagram

```
┌──────────────┐       ┌───────────────┐
│    users     │       │   exercises   │
├──────────────┤       ├───────────────┤
│ id (PK)      │       │ id (PK)       │
│ email        │       │ name_zh/en    │
│ password_hash│       │ type          │
│ role         │       │ category      │
│ language_pref│       │ description   │
└──────┬───────┘       │ video_url     │
       │               └───────┬───────┘
       │                       │
┌──────▼───────────────────────────────┐
│         user_plan_exercises          │
├──────────────────────────────────────┤
│ id (PK)                              │
│ user_plan_id (FK)                    │
│ exercise_id (FK)                     │
│ custom_name                          │
│ sets, reps, frequency                │
│ notes                                │
└──────────────────────────────────────┘
       ▲                       ▲
       │                       │
┌──────┴───────┐       ┌───────┴────────┐
│user_rehab_   │       │user_fitness_   │
│plans         │       │plans           │
├──────────────┤       ├────────────────┤
│ id (PK)      │       │ id (PK)        │
│ user_id (FK) │       │ user_id (FK)   │
│ surgery_id   │       │ template_id    │
│ template_id  │       │ status         │
│ status       │       └────────────────┘
└──────────────┘
       │
┌──────▼───────┐
│user_surgeries│
├──────────────┤
│ id (PK)      │
│ user_id (FK) │
│ surgery_type │
│ surgery_date │
└──────────────┘
```
