# Railway 部署 Dockerfile (v16 - auto migrate)
FROM node:20-bookworm

WORKDIR /app

# 安装 OpenSSL 3.0 (Debian Bookworm 默认版本)
RUN apt-get update && apt-get install -y openssl libssl3 && rm -rf /var/lib/apt/lists/*

# 复制所有 package.json
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

# 安装所有依赖
RUN npm install --workspaces

# 全局安装 Prisma CLI（使用项目版本）
RUN npm install -g prisma

# 复制所有源代码
COPY . .

# 生成 Prisma 客户端
RUN npx prisma generate --schema=./apps/api/prisma/schema.prisma

# 构建 API
WORKDIR /app/apps/api
RUN npm run build

WORKDIR /app

EXPOSE 3000

# 运行数据库迁移
CMD ["sh", "-c", "npx prisma migrate deploy --schema=./apps/api/prisma/schema.prisma && npx prisma db seed && node apps/api/dist/index.js"]
