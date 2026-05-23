# GymLog API · 阿里云国内部署指南

> 把后端 API 部署到阿里云服务器（杭州 47.114.113.75），对外提供 `https://api.gymlog.cn`。

---

## 📋 部署清单概览

```
准备阶段（本地）
  ├─ ✅ 阿里云账号企业实名（已完成）
  ├─ ⏳ 域名 gymlog.cn 持有者过户（审核中）
  └─ ⏳ ICP 备案（域名过户后启动）

服务器准备（备案前可做）
  ├─ 1. SSH 上服务器、装 Docker
  ├─ 2. 创建 Aliyun OSS Bucket + RAM 子用户
  ├─ 3. 创建邮件推送域名 + SMTP 密码
  └─ 4. clone 项目代码到 /opt/gymlog

部署上线（备案通过后）
  ├─ 5. 域名 api.gymlog.cn 解析到 47.114.113.75
  ├─ 6. 填好 .env.production
  ├─ 7. 跑 deploy.sh
  └─ 8. 跑 init-ssl.sh
```

---

## 🛠 服务器初始化（一次性）

### 1. SSH 登录
```bash
ssh ubuntu@47.114.113.75
```

### 2. 安装 Docker + Compose
```bash
# 装 Docker（阿里云脚本，省得拉国外镜像）
curl -fsSL https://get.docker.com | sudo sh -s -- --mirror Aliyun

# 把 ubuntu 用户加到 docker 组（避免每次 sudo）
sudo usermod -aG docker ubuntu
# 重新登录生效
exit && ssh ubuntu@47.114.113.75

# 验证
docker --version
docker compose version
```

### 3. 配置 Docker 国内镜像源（构建 / 拉镜像快很多）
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

### 4. 创建项目目录 + clone 代码
```bash
sudo mkdir -p /opt/gymlog
sudo chown ubuntu:ubuntu /opt/gymlog
cd /opt/gymlog
git clone https://github.com/zwshbb/rehab-app.git .
```

### 5. 创建阿里云 OSS Bucket（国内文件存储）
1. 控制台 → 对象存储 OSS → 创建 Bucket
2. 配置：
   - Bucket 名：`gymlog-cn`
   - 地域：**华东 1（杭州）**（和服务器同区，内网免流量费）
   - 读写权限：**公共读**
   - 版本控制：开启（防止误删）
3. 控制台 → RAM 访问控制 → 用户 → 创建用户
   - 用户名：`gymlog-api-oss`
   - 访问方式：勾选「OpenAPI 调用访问」
   - 创建后**保存 AccessKey ID + Secret**（关闭页面就再也看不到）
   - 给该用户授权：附加策略 `AliyunOSSFullAccess`（也可以更精细到只对 `gymlog-cn` bucket）

### 6. 创建阿里云邮件推送（国内邮件服务）
1. 控制台 → 邮件推送 → 域名管理 → 添加域名 `gymlog.cn`
2. 按提示在阿里云 DNS 里加 TXT/MX 记录（验证域名归属）
3. 域名验证通过 → 控制台 → 发信地址 → 创建：
   - 发信地址：`noreply@gymlog.cn`
   - 域名：`gymlog.cn`
   - **保存 SMTP 密码**
4. 备注：阿里云邮件推送 200 封/天免费，超出 ¥1/万封

---

## 🚀 部署上线流程

### Step 1: 域名解析（备案通过后）
阿里云 DNS 控制台 → `gymlog.cn` → 添加记录：
| 主机记录 | 类型 | 值 | TTL |
|---|---|---|---|
| `api` | A | `47.114.113.75` | 600 |

> 用 `dig api.gymlog.cn` 或 https://www.ipaddress.com/dns-lookup/ 验证 5-10 分钟后是否生效

### Step 2: 填环境变量
```bash
cd /opt/gymlog/apps/api/deploy/aliyun
cp .env.production.example .env.production
nano .env.production
```

需要填的值：
- `POSTGRES_PASSWORD` — 用 `openssl rand -base64 24` 生成
- `JWT_SECRET` — 用 `openssl rand -hex 32` 生成
- `ALIYUN_OSS_ACCESS_KEY_ID` / `ALIYUN_OSS_ACCESS_KEY_SECRET` — RAM 子用户那对
- `MAIL_USER` / `MAIL_PASS` — `noreply@gymlog.cn` + 邮件推送的 SMTP 密码
- `COMPANY_NAME` — 营业执照公司全称
- `ICP_NUMBER` — 备案号（备案下来后填）

```bash
chmod 600 .env.production    # 重要！防止其他用户读密钥
```

### Step 3: 首次部署
```bash
cd /opt/gymlog/apps/api/deploy/aliyun
bash scripts/deploy.sh
```

脚本会：
1. 检查环境
2. 构建 API 镜像（首次约 3-5 分钟）
3. 启动 Postgres + 等 healthy
4. 启动 API（自动跑 prisma migrate deploy）
5. 启动 nginx（HTTP-only，给 SSL 申请用）
6. 健康检查

完成后 `curl http://47.114.113.75/health` 应返回 200。

### Step 4: 申请 SSL 证书 + 切到 HTTPS
```bash
bash scripts/init-ssl.sh
```

脚本会：
1. 验证域名解析
2. 验证 80 端口可达
3. 用 Let's Encrypt 申请证书
4. 切换 nginx 到 HTTPS 配置
5. 重载 nginx
6. 设置每周一凌晨 3 点自动续期 cron

完成后 `curl https://api.gymlog.cn/health` 应返回 200。

### Step 5: 创建管理员账号
```bash
docker compose -f docker-compose.production.yml exec api npx tsx scripts/init-admin.ts
```

---

## 🔄 日常运维

### 部署新版本（拉 main 分支最新代码）
```bash
cd /opt/gymlog/apps/api/deploy/aliyun
bash scripts/update.sh
```
脚本会自动：备份数据库 → 拉代码 → 重新构建 → 滚动重启 → 健康检查。

### 回滚到上一版本
```bash
cd /opt/gymlog
git reset --hard HEAD~1
cd apps/api/deploy/aliyun
bash scripts/update.sh
```

### 查看日志
```bash
cd /opt/gymlog/apps/api/deploy/aliyun

# 全部
docker compose -f docker-compose.production.yml logs -f

# 单个服务
docker compose -f docker-compose.production.yml logs -f api
docker compose -f docker-compose.production.yml logs -f nginx
docker compose -f docker-compose.production.yml logs -f postgres
```

### 备份数据库（手动）
```bash
cd /opt/gymlog/apps/api/deploy/aliyun
docker compose -f docker-compose.production.yml exec postgres \
    pg_dump -U gymlog gymlog | gzip > "backups/manual_$(date +%Y%m%d_%H%M%S).sql.gz"
```

> 注：`update.sh` 每次会自动备份并保留最近 14 个

### 恢复数据库（紧急）
```bash
cd /opt/gymlog/apps/api/deploy/aliyun
gunzip -c backups/db_xxxxx.sql.gz | \
    docker compose -f docker-compose.production.yml exec -T postgres \
    psql -U gymlog gymlog
```

### 进入数据库 psql
```bash
docker compose -f docker-compose.production.yml exec postgres psql -U gymlog
```

---

## 🛡 安全清单

部署完成后，**必须**做以下事项：

- [ ] `chmod 600 .env.production` — 防止其他用户读密钥
- [ ] 阿里云控制台 → 安全组 → 只放行：22（SSH）、80（HTTP）、443（HTTPS）；**关掉 5432**（数据库不能对公网）
- [ ] SSH 改用密钥登录，禁用密码登录（`/etc/ssh/sshd_config` 里 `PasswordAuthentication no`）
- [ ] `ufw enable` 启用主机防火墙（白名单 22/80/443）
- [ ] 定期更新系统补丁：`sudo apt update && sudo apt upgrade -y`
- [ ] 检查证书过期时间：`docker compose ... run --rm certbot certificates`

---

## 📊 目录结构

```
apps/api/deploy/aliyun/
├── README.md                        ← 本文档
├── Dockerfile.production            ← 多阶段构建镜像
├── docker-compose.production.yml    ← 服务编排
├── .env.production.example          ← 环境变量模板
├── .env.production                  ← ❌ 生产实际值（不入 git）
├── nginx/
│   ├── nginx.conf                   ← nginx 主配
│   └── conf.d/
│       ├── http-only.conf           ← HTTP-only（SSL 申请前）
│       └── https.conf.disabled      ← HTTPS（SSL 申请后启用）
├── scripts/
│   ├── deploy.sh                    ← 首次部署
│   ├── update.sh                    ← 滚动更新（含数据库备份）
│   └── init-ssl.sh                  ← Let's Encrypt 证书申请 / 续期
├── backups/                         ← 数据库备份（自动生成）
└── logs/                            ← 应用 / nginx 日志（自动生成）
```

---

## 🐛 常见报错

### `prisma migrate deploy` 报 schema drift
```bash
docker compose ... exec api npx prisma migrate status
# 如果有未提交的迁移，对比开发环境后手动跑：
docker compose ... exec api npx prisma migrate resolve --applied <name>
```

### nginx 报 `host not found in upstream "api"`
- API 容器没起来，检查：`docker compose ... ps`
- API 健康检查失败，看日志：`docker compose ... logs api`

### SSL 申请失败 `urn:ietf:params:acme:error:dns`
- 域名 A 记录还没生效，等 5-10 分钟
- DNS 缓存：`dig +trace api.gymlog.cn` 强制重查

### SSL 申请失败 `Connection refused on port 80`
- 阿里云安全组没放行 80 端口
- nginx 没起来：`docker compose ... ps nginx`
- 服务器主机防火墙（ufw / firewalld）拦了 80

### API 启动报 `cannot find module '@prisma/client'`
- 镜像构建时 `prisma generate` 没跑成功
- 重新构建：`docker compose ... build --no-cache api`

### 上传图片失败
- 检查 `STORAGE_PROVIDER=aliyun-oss`
- 检查 RAM 子用户的 OSS 权限
- 看 API 日志的具体错误信息

---

## 📞 紧急联系

- 阿里云工单：控制台右上「工单」→ 提工单（一般 1 小时内回）
- Let's Encrypt 状态：https://letsencrypt.status.io/
- 项目 GitHub：https://github.com/zwshbb/rehab-app
