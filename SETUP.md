# 康复助手 - 开发环境设置指南

## 前提条件

### 1. 安装 Docker Desktop（必须）

由于应用使用 PostgreSQL 数据库，需要安装 Docker Desktop 来运行数据库容器。

**下载和安装步骤：**

1. 访问 Docker 官网下载页面：
   https://www.docker.com/products/docker-desktop/

2. 下载 Docker Desktop for Windows

3. 运行安装程序，按照向导完成安装

4. 启动 Docker Desktop，等待 Docker 引擎启动（状态栏显示绿色）

5. 验证安装：
   ```bash
   docker --version
   docker compose version
   ```

### 2. 安装 Node.js

确保已安装 Node.js 20+ 版本：
```bash
node --version  # 应该显示 v20.x.x 或更高
npm --version   # 应该显示 10.x.x 或更高
```

---

## 快速开始

### 步骤 1：安装依赖

在项目根目录运行：
```bash
npm install
```

### 步骤 2：配置环境变量

**后端环境变量** (`apps/api/.env`)：
```env
# 数据库配置（Docker PostgreSQL）
DATABASE_URL=postgresql://postgres:postgres_password@localhost:5432/rehab_db

# JWT 认证配置
JWT_SECRET=dev-secret-key-change-in-production
JWT_EXPIRES_IN=7d

# 应用配置
NODE_ENV=development
PORT=3001
```

**前端环境变量** (`apps/web/.env`)：
```env
VITE_API_URL=http://localhost:3001
```

### 步骤 3：启动 Docker 数据库

在项目根目录运行：
```bash
docker compose up -d db
```

等待数据库容器启动：
```bash
docker compose ps
# 应该看到 rehab-db 容器状态为 "healthy"
```

### 步骤 4：运行数据库迁移

```bash
npm run db:generate
npm run db:migrate
```

### 步骤 5：启动开发服务器

**方式 A：同时启动前后端**
```bash
npm run dev
```

**方式 B：分别启动**

后端 API：
```bash
npm run dev:api
```

前端 Web：
```bash
npm run dev:web
```

---

## 验证安装

### 1. 检查 API 健康状态

访问：http://localhost:3001/health

应该返回：
```json
{
  "status": "healthy",
  "timestamp": "..."
}
```

### 2. 测试用户注册

使用 curl 测试：
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test1234",
    "name": "测试用户"
  }'
```

成功响应：
```json
{
  "message": "注册成功",
  "user": {
    "id": "...",
    "email": "test@example.com",
    "name": "测试用户",
    "role": "USER"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 3. 测试用户登录

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test1234"
  }'
```

### 4. 测试前端

访问：http://localhost:3000

- 点击"登录"或"注册"按钮
- 测试用户注册和登录流程

---

## 常见问题

### Q1: Docker 容器无法启动

**解决方案：**
```bash
# 查看容器日志
docker compose logs db

# 重启容器
docker compose down
docker compose up -d db
```

### Q2: 端口被占用（EADDRINUSE）

**3001 端口被占用：**
```bash
# Windows: 查找占用端口的进程
netstat -ano | findstr :3001
# 然后 taskkill /PID <PID> /F

# 或者修改 apps/api/.env 中的 PORT
```

**3000 端口被占用：**
```bash
# 修改前端端口（在 vite.config.ts 中）
```

### Q3: Prisma 客户端未生成

**解决方案：**
```bash
npm run db:generate
```

### Q4: 数据库迁移失败

**解决方案：**
```bash
# 重置数据库（警告：删除所有数据）
docker compose down
docker volume rm rehab-project_postgres_data
docker compose up -d db

# 重新运行迁移
npm run db:migrate
```

---

## 下一步开发

完成环境设置后，可以继续开发以下功能：

1. **认证功能**（已完成）
   - ✅ 用户注册
   - ✅ 用户登录
   - ✅ JWT 认证
   - ⏳ 忘记密码
   - ⏳ 更新个人资料

2. **管理后台功能**
   - ⏳ 动作库管理
   - ⏳ 康复计划模板管理
   - ⏳ 锻炼计划模板管理

3. **用户功能**
   - ⏳ 手术记录管理
   - ⏳ 康复计划生成
   - ⏳ 锻炼计划创建
   - ⏳ 打卡功能

---

## 项目结构

```
rehab-project/
├── apps/
│   ├── api/              # 后端 API
│   │   ├── src/
│   │   │   ├── controllers/   # 控制器
│   │   │   ├── middleware/    # 中间件
│   │   │   ├── routes/        # 路由
│   │   │   ├── utils/         # 工具函数
│   │   │   └── index.ts       # 入口文件
│   │   ├── prisma/            # 数据库 Schema
│   │   └── .env               # 环境变量
│   │
│   └── web/              # 前端 Web
│       ├── src/
│       │   ├── components/    # UI 组件
│       │   ├── pages/         # 页面组件
│       │   ├── hooks/         # React Hooks
│       │   ├── lib/           # 工具库
│       │   └── App.tsx        # 主应用
│       └── .env               # 环境变量
│
├── docker-compose.yml    # Docker 配置
└── package.json          # 项目配置
```

---

## 有用的命令

```bash
# 开发
npm run dev              # 同时启动前后端
npm run dev:api          # 只启动后端
npm run dev:web          # 只启动前端

# 数据库
npm run db:generate      # 生成 Prisma 客户端
npm run db:migrate       # 运行数据库迁移
npm run db:studio        # 打开 Prisma Studio

# 构建
npm run build            # 构建所有项目
npm run build:api        # 只构建后端
npm run build:web        # 只构建前端

# 测试
npm run test             # 运行测试
```

---

## 获取帮助

如果遇到问题：
1. 检查本指南的"常见问题"部分
2. 查看相关日志输出
3. 参考项目文档
