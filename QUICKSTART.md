# 快速启动指南

## 前置要求

- Node.js 20+
- npm 或 pnpm
- Docker（可选，用于数据库）

## 第一次运行

### 1. 安装依赖

```bash
# 在项目根目录
npm install

# 或指定使用 pnpm
pnpm install
```

### 2. 配置环境变量

```bash
# 复制环境变量文件
cp .env.example .env

# 编辑 .env 文件，填入邮件服务等配置
```

### 3. 启动数据库

```bash
# 使用 Docker 启动 PostgreSQL
docker compose up -d db

# 等待数据库就绪
docker compose logs db
```

### 4. 运行数据库迁移

```bash
# 进入 API 目录
cd apps/api

# 生成 Prisma 客户端
npx prisma generate

# 运行迁移
npx prisma migrate dev --name init

# (可选) 添加种子数据
npm run db:seed
```

### 5. 启动开发服务器

```bash
# 返回项目根目录
cd ../..

# 启动所有服务（前端 + 后端）
npm run dev
```

或者分别启动：

```bash
# 终端 1 - 启动后端
cd apps/api
npm run dev

# 终端 2 - 启动前端
cd apps/web
npm run dev
```

## 访问应用

- 前端：http://localhost:3000
- 后端 API：http://localhost:3001
- API 健康检查：http://localhost:3001/health

## 运行测试

```bash
# 运行所有测试
npm test

# 运行前端测试
cd apps/web && npm test

# 运行后端测试
cd apps/api && npm test

# 生成覆盖率报告
npm run test:ci
```

## 常见问题

### 端口被占用

如果 3000 或 3001 端口被占用，修改对应的配置：
- 前端：修改 `apps/web/package.json` 中的 `dev` 脚本
- 后端：修改 `.env` 中的 `PORT`

### 数据库连接失败

检查 Docker 是否运行：
```bash
docker compose ps
```

重启数据库：
```bash
docker compose restart db
```

### Prisma 客户端过期

重新生成 Prisma 客户端：
```bash
cd apps/api
npx prisma generate
```

## 下一步

1. 创建管理员账号
2. 添加动作数据
3. 创建康复计划模板
4. 测试用户注册和登录
