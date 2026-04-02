# 康复/锻炼应用程序 - 完整规划

## 项目背景

开发一个 Web 应用程序，提供术后康复和健身锻炼两大核心功能。系统有两种用户角色：
- **管理者**：维护动作库、康复计划模板、查看数据报表
- **普通用户**：注册登录、创建手术/锻炼计划、打卡训练、查看个人报表

---

## 免费部署方案

### 完全免费的组合方案

| 组件 | 推荐服务 | 免费额度 | 限制 |
|------|----------|----------|------|
| **前端托管** | Vercel / Netlify | 无限 | 带宽 100GB/月，个人使用足够 |
| **后端托管** | Railway | $5 试用额度 | 约 $5 后需付费，或换其他免费层 |
| **后端托管** | Render | 免费层 | CPU 会休眠，首次请求慢 |
| **数据库** | Railway PostgreSQL | 包含在$5 内 | 同上 |
| **数据库** | Neon | 免费 0.5GB | Serverless PostgreSQL |
| **文件存储** | Cloudflare R2 | 10GB/月 | 超出后$0.015/GB |
| **邮件服务** | 阿里云邮件推送 | 2000 封/天 | 完全免费 |
| **邮件服务** | SendGrid | 100 封/天 | 额度较低 |

---

### 方案 A: Vercel + Railway + Cloudflare R2（推荐）

**月成本：首月免费，之后约 $5-10/月**

```
┌─────────────┐     ┌─────────────┐
│   Vercel    │     │   Railway   │
│   (前端)    │     │   (后端)    │
│   免费      │     │   $5 试用    │
└─────────────┘     └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │  PostgreSQL │
                    │  (包含)      │
                    └─────────────┘

┌─────────────┐     ┌─────────────┐
│ Cloudflare  │     │   阿里云    │
│     R2      │     │   邮件推送   │
│   10GB 免费  │     │  2000 封免费 │
└─────────────┘     └─────────────┘
```

**步骤**
1. Vercel 部署前端（绑定 GitHub 自动部署）
2. Railway 部署后端 + 数据库（$5 额度用完前迁移）
3. Cloudflare R2 存储用户上传的文件
4. 阿里云邮件推送发送邮件

**额度用完后怎么办？**
- Railway $5 用完后，可以：
  - 迁移到 Render 免费层（但 CPU 会休眠）
  - 迁移到 Neon 免费数据库 + Railway/Render 无状态后端
  - 付费 $7-15/月继续使用 Railway

---

### 方案 B: Vercel + Render + Neon（完全免费但有限制）

**月成本：$0**

```
┌─────────────┐     ┌─────────────┐
│   Vercel    │     │   Render    │
│   (前端)    │     │   (后端)    │
│   免费      │     │   免费层    │
└─────────────┘     └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │    Neon     │
                    │  PostgreSQL │
                    │  0.5GB 免费  │
                    └─────────────┘
```

**Render 免费层限制**
- CPU：共享，性能较低
- 休眠：15 分钟无请求后休眠，下次请求需等待 30 秒唤醒
- 适合：测试、演示、极低频使用

**Neon 免费层限制**
- 存储：0.5GB
- 计算：Serverless，按用量计费（免费额度内够用）

---

### 方案 C: 完全本地部署（开发/内网测试）

**月成本：$0**

如果你只是想开发测试，或者在内网使用：

```bash
# 本地运行所有服务
docker compose up -d

# 前端：http://localhost:3000
# 后端：http://localhost:3001
# 数据库：localhost:5432
```

**优点**
- 完全免费
- 数据完全本地控制
- 无需担心额度

**缺点**
- 只能本地访问
- 需要自己维护服务器
- 无法分享给其他人使用

---

## 免费方案的问题和解决方案

### 问题 1: Railway $5 额度用完后怎么办？

**解决方案**
1. 迁移到 **Neon (免费数据库)** + **Render (免费后端)**
2. 拆分服务：前端 Vercel + 后端多账号 Railway
3. 付费升级 Railway ($7/月起)

**迁移步骤 (Railway → Neon + Render)**
```bash
# 1. 创建 Neon 数据库
# neon.tech 注册 → 创建项目 → 获取连接字符串

# 2. 导出 Railway 数据
pg_dump $RAILWAY_DB_URL > backup.sql

# 3. 导入到 Neon
psql $NEON_DB_URL < backup.sql

# 4. 更新 Render 环境变量
DATABASE_URL=postgresql://...

# 5. 重新部署
```

---

### 问题 2: 文件存储 10GB 用完后怎么办？

**解决方案**
1. 清理无用文件（用户删除的计划关联文件）
2. 压缩上传的图片/视频
3. 升级 Cloudflare R2 ($0.015/GB，很便宜)
4. 限制用户上传文件大小和数量

**优化建议**
```env
# 限制上传大小
MAX_UPLOAD_SIZE=5242880  # 5MB

# 图片自动压缩
# 使用 sharp 库在上传时压缩

# 视频转码
# 使用 ffmpeg 压缩视频
```

---

### 问题 3: 邮件 2000 封/天用完后怎么办？

**解决方案**
1. 降低提醒频率（从每天改为每周）
2. 只发送关键提醒（连续 3 次、7 次未打卡）
3. 添加多个邮件账号轮换
4. 升级付费计划（一般用不完）

**实际用量估算**
```
假设 100 个活跃用户：
- 注册确认邮件：100 封（一次性）
- 密码找回：极少
- 缺卡提醒：假设 10% 用户缺卡，每人 1 封 = 10 封/天
- 计划完成祝贺：假设每天 2 人完成 = 2 封/天

合计：约 12-20 封/天 << 2000 封
```

---

### 问题 4: 免费层的性能问题

| 问题 | 表现 | 解决方案 |
|------|------|----------|
| Render 休眠 | 首次请求等待 30 秒 | 使用 UptimeRobot 每 10 分钟 ping 一次 |
| 数据库慢 | 查询延迟高 | 添加 Redis 缓存（Upstash 免费层） |
| 带宽限制 | 图片加载慢 | 使用 CDN（Cloudflare 免费） |

---

### 问题 5: 数据备份

**免费方案的备份策略**

```bash
# Railway/Nech 数据库自动备份
# - Railway: 自动每日备份（付费功能）
# - Neon: 需要手动导出

# 手动备份脚本
#!/bin/bash
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql
# 存储到本地或上传到 GitHub Private Repo
```

**推荐**
- 开发阶段：本地定期 `pg_dump`
- 生产阶段：使用付费层的自动备份，或自建备份脚本

---

## 推荐路线

### 阶段 1: 开发测试（$0/月）
- 本地 Docker 开发
- 完全免费

### 阶段 2: 内测上线（$0/月，3-6 个月）
- Vercel 前端
- Railway 后端（$5 额度）
- Cloudflare R2 存储
- 阿里云邮件推送

### 阶段 3: 正式运营（约 ¥50-100/月）
- 当 Railway $5 用完后
- 迁移到云服务器或付费 PaaS
- 根据实际用户数调整配置

---

## 部署方案

### 方案一：Docker Compose 一键部署（推荐初学者）

**架构图**
```
┌─────────────────────────────────────────────────────┐
│              云服务器 (Ubuntu 22.04)                 │
│  ┌───────────────────────────────────────────────┐  │
│  │  Nginx (反向代理 + HTTPS)                      │  │
│  │  :80, :443                                    │  │
│  └───────────────────────────────────────────────┘  │
│           │                    │                    │
│  ┌────────▼───────┐   ┌────────▼───────┐           │
│  │  Frontend      │   │  Backend API   │           │
│  │  (静态文件)     │   │  (PM2/Node)    │           │
│  │  :3000         │   │  :3001         │           │
│  └────────────────┘   └────────┬───────┘           │
│                                │                    │
│                       ┌────────▼───────┐           │
│                       │  PostgreSQL    │           │
│                       │  :5432         │           │
│                       └────────────────┘           │
│                                                    │
│  ┌────────────────┐   ┌────────────────┐           │
│  │  邮件服务       │   │  文件存储       │           │
│  │  (SMTP 外部)    │   │  (本地/OSS)     │           │
│  └────────────────┘   └────────────────┘           │
└─────────────────────────────────────────────────────┘
```

**服务器要求**
| 配置 | 要求 |
|------|------|
| CPU | 2 核或以上 |
| 内存 | 4GB 或以上 |
| 存储 | 40GB SSD |
| 系统 | Ubuntu 22.04 LTS |
| 网络 | 公网 IP，开放 80/443 端口 |

**部署步骤**

```bash
# 1. 购买并配置服务器
# 阿里云/腾讯云购买 ECS → 选择 Ubuntu 22.04 → 设置 SSH 密钥

# 2. SSH 登录服务器
ssh root@your-server-ip

# 3. 安装 Docker
curl -fsSL https://get.docker.com | sh
systemctl enable docker
systemctl start docker

# 4. 安装 Docker Compose
docker compose version  # 确认已安装

# 5. 克隆项目
git clone <your-repo> /opt/rehab-project
cd /opt/rehab-project

# 6. 配置环境变量
cp .env.example .env
nano .env  # 编辑配置

# 7. 启动服务
docker compose up -d

# 8. 运行数据库迁移
docker compose exec api npx prisma migrate deploy

# 9. 创建管理员账号
docker compose exec api npm run create-admin
```

**docker-compose.yml 示例**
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

**成本估算**
| 项目 | 费用 |
|------|------|
| 云服务器 (2 核 4G) | ¥80/月 |
| 域名 | ¥6/月 (¥70/年) |
| 对象存储 | ¥10-30/月 |
| 邮件服务 | 免费 (2000 封/天内) |
| **合计** | **约 ¥100-120/月** |

---

### 方案二：Vercel + Railway 云部署（免运维）

**架构图**
```
┌─────────────────┐     ┌─────────────────┐
│    Vercel       │     │    Railway      │
│   (前端静态)     │     │  (后端 API)      │
│   :443 HTTPS    │────▶│   :443 HTTPS    │
│                 │     │                 │
│ - React SPA     │     │ - Express API   │
│ - Tailwind CSS  │     │ - Prisma ORM    │
│ - i18n          │     │ - JWT Auth      │
└─────────────────┘     └────────┬────────┘
                                 │
                          ┌──────▼─────────┐
                          │   PostgreSQL   │
                          │   (托管数据库)  │
                          └────────────────┘

┌─────────────────┐     ┌─────────────────┐
│   Cloudflare    │     │   SendGrid/     │
│      R2         │     │   阿里云邮件     │
│  (文件存储)      │     │   (邮件服务)     │
└─────────────────┘     └─────────────────┘
```

**部署步骤**

#### 前端部署到 Vercel

```bash
# 1. 全局安装 Vercel CLI
npm install -g vercel

# 2. 登录 Vercel
vercel login

# 3. 进入前端目录
cd apps/web

# 4. 部署
vercel --prod
```

**Vercel 配置 (.vercel/project.json)**
```json
{
  "projectId": "prj_xxx",
  "orgId": "team_xxx"
}
```

**Vercel 环境变量**
```
NEXT_PUBLIC_API_URL=https://your-api-production.up.railway.app
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

#### 后端部署到 Railway

```bash
# 1. 安装 Railway CLI
npm install -g @railway/cli

# 2. 登录
railway login

# 3. 进入后端目录
cd apps/api

# 4. 创建项目
railway init

# 5. 添加 PostgreSQL
railway add postgresql

# 6. 设置环境变量
railway variables set NODE_ENV=production
railway variables set JWT_SECRET=$(openssl rand -hex 32)
railway variables set MAIL_HOST=smtp.163.com
railway variables set MAIL_PORT=465
railway variables set MAIL_USER=your-email@163.com
railway variables set MAIL_PASS=your-smtp-pass

# 7. 部署
railway up
```

#### 配置自定义域名

```bash
# Railway 域名
railway domains add api.your-domain.com

# Vercel 域名在 Vercel 控制台配置
```

**成本估算**
| 项目 | 免费额度 | 付费价格 |
|------|----------|----------|
| Vercel | 100GB 带宽/月 | $20/月 (Pro) |
| Railway | $5 试用 | $7-15/月 (按用量) |
| Cloudflare R2 | 10GB/月 | $0.015/GB |
| 域名 | - | $12/年 |
| **合计** | **首月$5，之后约$20-40/月** |

---

### 方案三：GitHub Actions CI/CD + 自建服务器

**工作流程**
```
开发者推送代码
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
│ 构建镜像 │ │ 运行测试 │
└────┬────┘ └─────────┘
     │
     ▼
┌─────────────────┐
│  推送 Docker Hub │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  服务器拉取镜像  │
│  自动重启服务    │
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

## 开发环境配置

### 本地开发启动

```bash
# 1. 克隆项目
git clone <your-repo>
cd rehab-project

# 2. 安装依赖
npm install
# 或
pnpm install

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env 文件

# 4. 启动开发服务
npm run dev
# 或
pnpm dev

# 5. 访问应用
# 前端：http://localhost:3000
# 后端：http://localhost:3001/api
```

### .env.example

```env
# 数据库
DATABASE_URL=postgresql://rehab:password@localhost:5432/rehab_db
# 或 SQLite
# DATABASE_URL=file:./dev.db

# JWT 配置
JWT_SECRET=your-development-jwt-secret-change-in-prod
JWT_EXPIRES_IN=7d

# 邮件服务
MAIL_HOST=smtp.163.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your-email@163.com
MAIL_PASS=your-smtp-password
MAIL_FROM=noreply@your-domain.com

# 应用配置
NODE_ENV=development
API_URL=http://localhost:3001
FRONTEND_URL=http://localhost:3000

# 文件存储
UPLOAD_DIR=./uploads
MAX_UPLOAD_SIZE=10485760

# 定时任务
CHECKIN_REMINDER_CRON=0 9 * * *
```

---

## 文件存储方案

### 开发环境
- 本地文件系统存储
- 路径：`./uploads/`
- 分类：`/images`, `/videos`, `/avatars`

### 生产环境

| 方案 | 优点 | 缺点 | 成本 |
|------|------|------|------|
| **本地存储** | 简单、无额外成本 | 扩展性差、备份麻烦 | 包含在服务器内 |
| **阿里云 OSS** | 稳定、CDN 加速 | 需要额外配置 | ¥20-50/月 |
| **Cloudflare R2** | 无出口流量费、兼容 S3 | 国内访问较慢 | 10GB 免费 |
| **AWS S3** | 全球最成熟 | 出口流量费高 | $0.023/GB |

**推荐：初期用本地存储，用户增长后迁移到 OSS/R2**

---

## 完整功能清单

### 管理者功能

| 模块 | 功能点 |
|------|--------|
| 动作库管理 | 增删改查动作、上传媒体文件、多语言录入 |
| 康复阶段管理 | 定义康复阶段、配置注意事项 |
| 康复计划模板 | 创建模板、配置各阶段动作 |
| 锻炼计划模板 | 创建模板、配置每周训练 |
| 用户管理 | 查看用户列表、禁用/启用账号 |
| 数据报表 | 用户统计、打卡率、完成率图表 |

### 普通用户功能

| 模块 | 功能点 |
|------|--------|
| 账户管理 | 邮箱注册、登录、密码找回、语言偏好 |
| 手术记录 | 创建/编辑手术信息 |
| 康复计划 | 基于手术生成计划、每日打卡、自定义调整 |
| 锻炼计划 | 选择模板创建计划、每日打卡、自定义调整 |
| 学习中心 | 浏览动作库、观看教学视频（无需登录） |
| 个人报表 | 打卡历史、完成率、进步曲线 |
| 消息通知 | 邮件提醒、计划完成祝贺 |

---

## 数据库 ER 图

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
