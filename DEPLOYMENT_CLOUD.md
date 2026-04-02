# 康复助手 - 云平台部署指南

## 部署架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                        用户访问                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  前端层 - Vercel (全球 CDN 加速)                                 │
│  https://your-app.vercel.app                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  React 18 + Vite 静态资源                                │   │
│  │  自动 HTTPS / 自动压缩 / 边缘缓存                         │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ API 请求
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  后端层 - Railway / Render                                      │
│  https://your-api.railway.app                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Node.js + Express API 服务                               │   │
│  │  JWT 认证 / 文件上传 / 定时任务                            │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ 数据库连接
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  数据层 - Railway PostgreSQL / Neon                             │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  PostgreSQL 15                                            │   │
│  │  自动备份 / 高可用 / SSL 连接                              │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 第一部分：数据库部署

### 选项 A：Railway PostgreSQL（推荐）

**步骤：**

1. 访问 [railway.app](https://railway.app) 并用 GitHub 账号登录

2. 点击 "New Project" → "Provision PostgreSQL"

3. 等待数据库创建完成，点击数据库卡片

4. 进入 "Data" 标签页，复制连接字符串（格式如下）：
   ```
   postgresql://user:password@host:port/database
   ```

5. 点击进入 "Settings" → 点击 "Copy Domain" 记录数据库地址

**免费额度：**
- 每月 $5 免费额度
- 数据库存储 1GB
- 足够个人/小团队使用

### 选项 B：Neon PostgreSQL（完全免费）

**步骤：**

1. 访问 [neon.tech](https://neon.tech) 并用 GitHub 账号登录

2. 点击 "Create a project"

3. 输入项目名称（如：rehab-app）

4. 创建完成后，复制连接字符串（格式如下）：
   ```
   postgresql://user:password@ep-xxx.region.aws.neon.tech/database?sslmode=require
   ```

**免费额度：**
- 0.5 GB 存储
- 无服务器架构，按使用量计费
- 完全免费层级

---

## 第二部分：后端 API 部署

### 使用 Railway 部署 API

**步骤：**

1. **准备代码**
   ```bash
   cd /d/claude/rehab-project
   # 确保代码已提交到 GitHub
   git init
   git add .
   git commit -m "Initial commit"
   # 推送到 GitHub
   git remote add origin https://github.com/your-username/rehab-project.git
   git push -u origin main
   ```

2. **在 Railway 创建服务**
   - 访问 [railway.app](https://railway.app)
   - 点击 "New Project" → "Deploy from GitHub repo"
   - 选择你的 `rehab-project` 仓库

3. **配置环境变量**
   
   在 Railway 面板中点击 "Variables"，添加以下变量：

   | 变量名 | 值 | 说明 |
   |-------|-----|------|
   | `DATABASE_URL` | `postgresql://...` | 从第一部分复制 |
   | `JWT_SECRET` | `your-super-secret-key-min-32-chars` | 随机 32 位密钥 |
   | `JWT_EXPIRES_IN` | `7d` | Token 有效期 |
   | `PORT` | `3000` | Railway 会自动分配 |
   | `NODE_ENV` | `production` | 生产环境 |
   | `API_URL` | `https://your-api.railway.app` | 部署后获取 |
   | `FRONTEND_URL` | `https://your-app.vercel.app` | 前端地址 |
   | `UPLOAD_DIR` | `/app/uploads` | Railway 文件系统路径 |
   | `MAX_UPLOAD_SIZE` | `10485760` | 10MB 限制 |

4. **配置 Procfile（项目根目录创建）**
   
   创建文件 `apps/api/Procfile`：
   ```
   web: node dist/index.js
   ```

5. **配置 railway.toml（项目根目录创建）**
   
   创建文件 `apps/api/railway.toml`：
   ```toml
   [build]
   command = "npm run build"
   
   [deploy]
   startCommand = "node dist/index.js"
   restartPolicyType = "ON_FAILURE"
   ```

6. **等待部署完成**
   - Railway 会自动检测 Node.js 项目
   - 自动运行 `npm install` 和 `npm run build`
   - 部署成功后会分配一个 `*.railway.app` 域名

---

### 使用 Render 部署 API（备选）

**步骤：**

1. 访问 [render.com](https://render.com) 并用 GitHub 账号登录

2. 点击 "New" → "Web Service"

3. 连接你的 GitHub 仓库

4. 配置服务：
   - **Name**: `rehab-api`
   - **Region**: 选择离用户最近的（推荐 Tokyo 或 Singapore）
   - **Branch**: `main`
   - **Root Directory**: `apps/api`
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node dist/index.js`

5. 配置环境变量（与 Railway 相同）

6. 选择实例类型：
   - **Free**: 免费但会休眠（不适合生产）
   - **Standard**: $7/月（推荐）

---

## 第三部分：前端部署

### 使用 Vercel 部署前端

**步骤：**

1. **准备代码**
   
   确保前端构建配置正确，检查 `apps/web/vite.config.ts`：
   ```typescript
   define: {
     'import.meta.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL || 'https://your-api.railway.app')
   }
   ```

2. **安装 Vercel CLI（可选）**
   ```bash
   npm i -g vercel
   ```

3. **部署方式 A：通过 Vercel 官网**
   
   - 访问 [vercel.com](https://vercel.com) 并用 GitHub 账号登录
   - 点击 "Add New Project"
   - 选择 `rehab-project` 仓库
   - 配置：
     - **Framework Preset**: `Vite`
     - **Root Directory**: `apps/web`
     - **Build Command**: `npm run build`
     - **Output Directory**: `dist`
   
   - 添加环境变量：
     | 变量名 | 值 |
     |-------|-----|
     | `VITE_API_URL` | `https://your-api.railway.app` |

4. **部署方式 B：通过 CLI**
   ```bash
   cd /d/claude/rehab-project/apps/web
   
   # 登录 Vercel
   vercel login
   
   # 部署（首次）
   vercel --prod
   
   # 或关联现有项目
   vercel link
   vercel --prod
   ```

5. **配置自定义域名（可选）**
   - 在 Vercel 项目设置中点击 "Domains"
   - 添加你的域名
   - 按照提示配置 DNS 记录

---

## 第四部分：配置文件

### 项目根目录创建 `.vercelignore`
```
node_modules
.git
*.log
.DS_Store
apps/api
dist
uploads
```

### 项目根目录创建 `vercel.json`
```json
{
  "buildCommand": "cd apps/web && npm install && npm run build",
  "outputDirectory": "apps/web/dist",
  "devCommand": "cd apps/web && npm run dev",
  "installCommand": "npm install"
}
```

### Railway/Render 环境变量完整列表

```bash
# 数据库
DATABASE_URL=postgresql://user:pass@host:port/db

# 认证
JWT_SECRET=your-super-secret-random-string-at-least-32-characters
JWT_EXPIRES_IN=7d

# 应用
NODE_ENV=production
PORT=3000
API_URL=https://your-api.railway.app
FRONTEND_URL=https://your-app.vercel.app

# 文件上传
UPLOAD_DIR=/app/uploads
MAX_UPLOAD_SIZE=10485760

# 邮件服务（可选）
MAIL_HOST=smtp.163.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your-email@163.com
MAIL_PASS=your-password
```

---

## 第五部分：部署验证

### 1. 检查数据库连接

```bash
# 在 Railway/Render 查看日志，确认数据库连接成功
# 应该看到类似输出：
# ✅ Prisma Client 已连接数据库
```

### 2. 检查 API 服务

访问：`https://your-api.railway.app/health` 或 `https://your-api.railway.app/api/users`

预期响应：
```json
{"message": "API is running"}
```
或 401（需要认证）

### 3. 检查前端

访问：`https://your-app.vercel.app`

确认：
- [ ] 页面正常加载
- [ ] 可以登录/注册
- [ ] 能调用 API 获取数据
- [ ] 文件上传正常

### 4. 初始化数据库

首次部署后，需要运行数据库迁移：

**Railway 方式：**
```bash
# 在 Railway 面板中点击 "Open Shell"
npx prisma migrate deploy
npx prisma db seed
```

**本地方式：**
```bash
cd apps/api
DATABASE_URL="postgresql://..." npx prisma migrate deploy
DATABASE_URL="postgresql://..." npx prisma db seed
```

---

## 第六部分：成本估算

### 完全免费方案

| 服务 | 免费额度 | 是否够用 |
|------|---------|---------|
| Vercel 前端 | 100GB 流量/月 | ✅ 足够 |
| Railway 后端 | $5 额度/月 | ⚠️ 可能不够 |
| Railway 数据库 | 1GB 存储 | ✅ 足够 |

### 推荐生产方案（约 $10/月）

| 服务 | 方案 | 价格 |
|------|------|------|
| Vercel 前端 | Pro（可选） | $0-20/月 |
| Railway 后端 | Standard | $7/月 |
| Neon 数据库 | Free | $0/月 |
| **总计** | | **约 $7-27/月** |

---

## 第七部分：常见问题

### Q1: Railway 部署后访问 404
**解决：** 确保 `Procfile` 正确配置：
```
web: node dist/index.js
```

### Q2: 前端无法连接 API
**解决：** 
1. 检查前端环境变量 `VITE_API_URL` 是否正确
2. 确保 API 服务正在运行
3. 检查 CORS 配置（`FRONTEND_URL` 环境变量）

### Q3: 数据库迁移失败
**解决：**
```bash
# 强制重置迁移
npx prisma migrate resolve --applied "migration_name"
# 或重新生成 client
npx prisma generate
```

### Q4: 文件上传失败
**解决：** 
Railway 是临时文件系统，建议改用云存储：
- 阿里云 OSS
- 七牛云
- AWS S3

---

## 第八部分：CI/CD 自动化

### GitHub Actions 配置

创建 `.github/workflows/deploy.yml`：

```yaml
name: Deploy to Cloud

on:
  push:
    branches: [main]

jobs:
  deploy-api:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Deploy to Railway
        uses: railwayapp/railway-action@v1
        with:
          railway_token: ${{ secrets.RAILWAY_TOKEN }}

  deploy-web:
    runs-on: ubuntu-latest
    needs: deploy-api
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

---

## 快速开始检查清单

- [ ] GitHub 仓库已创建并推送代码
- [ ] Railway 账号已注册
- [ ] Vercel 账号已注册
- [ ] 数据库已创建，复制了连接字符串
- [ ] API 服务已部署到 Railway
- [ ] 前端已部署到 Vercel
- [ ] 环境变量已正确配置
- [ ] 数据库迁移已运行
- [ ] 登录/注册功能测试通过
- [ ] 文件上传功能测试通过

---

**准备就绪后，告诉我，我会帮你执行具体的部署步骤！**
