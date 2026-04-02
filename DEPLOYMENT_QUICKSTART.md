# 云平台部署快速开始

## 准备工作

1. **安装必要工具**
   ```bash
   # 安装 Vercel CLI
   npm install -g vercel
   
   # 安装 Railway CLI
   npm install -g @railway/cli
   ```

2. **注册账号**
   - [Vercel](https://vercel.com) - 用 GitHub 账号登录
   - [Railway](https://railway.app) - 用 GitHub 账号登录

## 部署步骤

### 1. 推送代码到 GitHub

```bash
cd /d/claude/rehab-project

git init
git add .
git commit -m "Prepare for cloud deployment"

# 替换为你的 GitHub 仓库
git remote add origin https://github.com/YOUR_USERNAME/rehab-project.git
git push -u origin main
```

### 2. 部署数据库（Railway）

1. 访问 [Railway](https://railway.app)
2. 点击 "New Project" → "Provision PostgreSQL"
3. 等待创建完成，点击数据库卡片
4. 进入 "Data" 标签页，复制连接字符串（格式：`postgresql://user:pass@host:port/db`）

### 3. 部署 API（Railway）

1. 在 Railway 项目页面，点击 "New" → "GitHub Repo"
2. 选择 `rehab-project` 仓库
3. 点击 "Deploy"
4. 部署成功后，点击服务卡片进入详情
5. 点击 "Variables"，添加以下环境变量：

   ```
   DATABASE_URL=postgresql://...  (从步骤 2 复制)
   JWT_SECRET=your-secret-key-min-32-characters
   JWT_EXPIRES_IN=7d
   NODE_ENV=production
   PORT=3000
   UPLOAD_DIR=/app/uploads
   MAX_UPLOAD_SIZE=10485760
   ```

6. 记录 Railway 分配的域名（如：`https://your-api.railway.app`）

### 4. 部署前端（Vercel）

1. 访问 [Vercel](https://vercel.com)
2. 点击 "Add New Project"
3. 导入 GitHub 仓库 `rehab-project`
4. 配置：
   - **Framework Preset**: Vite
   - **Root Directory**: `apps/web`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

5. 添加环境变量：
   ```
   VITE_API_URL=https://your-api.railway.app  (从步骤 3 获取)
   ```

6. 点击 "Deploy"
7. 部署成功后，记录 Vercel 分配的域名（如：`https://your-app.vercel.app`）

### 5. 更新 API 环境变量

回到 Railway，添加/更新以下环境变量：

```
FRONTEND_URL=https://your-app.vercel.app  (从步骤 4 获取)
API_URL=https://your-api.railway.app      (从步骤 3 获取)
```

### 6. 运行数据库迁移

在 Railway 中：
1. 点击 API 服务卡片
2. 点击 "Open Shell"
3. 运行：
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```

### 7. 创建管理员账号

在 Railway Shell 中运行：
```bash
node scripts/create-admin.js
```

如果没有脚本，可以手动在数据库中创建，或注册后手动提升权限。

---

## 验证部署

### 检查 API

```bash
# 访问健康检查端点
curl https://your-api.railway.app/health

# 应该返回：{"message": "API is running"} 或 401
```

### 检查前端

访问 `https://your-app.vercel.app`

### 测试功能

- [ ] 用户注册
- [ ] 用户登录
- [ ] 创建计划
- [ ] 文件上传

---

## 后续操作

### 查看日志

```bash
# Railway API 日志
railway logs

# Vercel 前端日志
vercel logs
```

### 重新部署

```bash
# Railway
railway up

# Vercel
vercel --prod
```

### 自定义域名

**Vercel:**
1. 进入项目设置 → Domains
2. 添加你的域名
3. 按提示配置 DNS

**Railway:**
1. 进入服务设置 → Networking
2. 点击 "Generate Domain" 或添加自定义域名

---

## 故障排查

### API 无法连接数据库
- 检查 `DATABASE_URL` 是否正确
- 确保数据库正在运行

### 前端无法调用 API
- 检查 `VITE_API_URL` 是否正确
- 检查 CORS 配置（`FRONTEND_URL`）

### 构建失败
```bash
# 本地测试构建
cd apps/api && npm run build
cd apps/web && npm run build
```

---

## 成本估算

| 服务 | 免费额度 | 付费方案 |
|------|---------|---------|
| Railway | $5/月 | $7/月起 |
| Vercel | 100GB/月 | $20/月起 |
| **总计** | **基本免费** | **约 $7-27/月** |

---

## 环境变量参考

### API (Railway)

| 变量 | 必填 | 说明 |
|------|------|------|
| `DATABASE_URL` | ✅ | PostgreSQL 连接字符串 |
| `JWT_SECRET` | ✅ | 32 位以上随机字符串 |
| `JWT_EXPIRES_IN` | | Token 有效期，默认 7d |
| `NODE_ENV` | | production |
| `PORT` | | Railway 自动分配 |
| `API_URL` | | API 地址 |
| `FRONTEND_URL` | | 前端地址（CORS） |
| `UPLOAD_DIR` | | /app/uploads |
| `MAX_UPLOAD_SIZE` | | 10485760 (10MB) |
| `MAIL_*` | | 邮件服务（可选） |

### Web (Vercel)

| 变量 | 必填 | 说明 |
|------|------|------|
| `VITE_API_URL` | ✅ | API 地址 |

---

**准备就绪后，执行下一步部署！**
