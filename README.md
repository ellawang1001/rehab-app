# 康复助手 Rehab Assistant

一个专业的术后康复和健身锻炼管理平台，支持中英文双语。

## 🌟 功能特性

### 管理者功能
- 📋 动作库管理（支持图片/视频）
- 🏥 康复计划模板配置
- 💪 锻炼计划模板配置
- 📊 用户管理和数据报表

### 用户功能
- 📧 邮箱注册登录
- 🏥 手术记录管理
- 📝 个性化康复计划生成
- ✅ 锻炼计划创建和打卡
- 📈 进度追踪和报表

## 🛠️ 技术栈

### 前端
- **React 18** + TypeScript
- **Tailwind CSS** + shadcn/ui
- **React Router** v6
- **i18next**（国际化）

### 后端
- **Node.js** + Express
- **Prisma ORM**
- **PostgreSQL**
- **JWT** 认证
- **bcryptjs** 密码加密

### 开发工具
- **Docker Compose** 容器化
- **tsx** TypeScript 运行
- **Vitest** 测试框架

## 🚀 快速开始

### 1. 前提条件

- Node.js 20+
- Docker Desktop（用于运行 PostgreSQL）

### 2. 安装步骤

```bash
# 克隆项目
cd rehab-project

# 安装依赖
npm install

# 配置环境变量
# 复制 apps/api/.env.example 为 apps/api/.env
# 复制 apps/web/.env.example 为 apps/web/.env
```

### 3. 启动数据库

```bash
# 使用 Docker Compose 启动 PostgreSQL
docker compose up -d db

# 等待数据库就绪
docker compose ps
```

### 4. 运行数据库迁移

```bash
# 生成 Prisma 客户端
npm run db:generate

# 执行数据库迁移
npm run db:migrate
```

### 5. 启动开发服务器

```bash
# 同时启动前后端
npm run dev

# 或分别启动
npm run dev:api    # 后端 API (http://localhost:3001)
npm run dev:web    # 前端 Web (http://localhost:3000)
```

## 📖 API 文档

### 认证端点

| 方法 | 端点 | 描述 | 认证 |
|------|------|------|------|
| POST | `/api/auth/register` | 用户注册 | ❌ |
| POST | `/api/auth/login` | 用户登录 | ❌ |
| GET | `/api/auth/me` | 获取当前用户 | ✅ |
| POST | `/api/auth/logout` | 用户登出 | ✅ |
| PUT | `/api/auth/profile` | 更新用户信息 | ✅ |

### 测试 API

```bash
# 使用提供的测试脚本（Windows）
cd apps/api
test-auth.bat

# 或使用 curl 手动测试
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test1234","name":"测试用户"}'
```

## 📁 项目结构

```
rehab-project/
├── apps/
│   ├── api/              # 后端 API
│   │   ├── src/
│   │   │   ├── controllers/   # 控制器
│   │   │   ├── middleware/    # 中间件
│   │   │   ├── routes/        # 路由
│   │   │   ├── utils/         # 工具函数
│   │   │   └── index.ts       # 入口
│   │   ├── prisma/            # 数据库 Schema
│   │   └── test-auth.bat      # API 测试脚本
│   │
│   └── web/              # 前端 Web
│       ├── src/
│       │   ├── components/    # UI 组件
│       │   ├── hooks/         # React Hooks
│       │   ├── lib/           # 工具库
│       │   ├── pages/         # 页面
│       │   └── App.tsx        # 主应用
│       └── .env               # 环境变量
│
├── rehab/              # 康复资料
├── exercise/           # 锻炼资料
├── docker-compose.yml  # Docker 配置
├── SETUP.md           # 详细设置指南
└── STATUS.md          # 开发进度
```

## 📝 开发命令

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

## 📄 许可证

MIT

## 🤝 贡献

欢迎贡献代码、报告问题或提出建议！

---

**开发进度**: 认证系统已完成 ✅

详见 [STATUS.md](./STATUS.md) 获取完整的开发进度报告。
