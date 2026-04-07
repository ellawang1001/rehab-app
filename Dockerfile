# Railway 部署 Dockerfile (v18 - with seed)
FROM node:20-bookworm

WORKDIR /app

# 安装 OpenSSL 3.0 和 PostgreSQL 客户端
RUN apt-get update && apt-get install -y openssl libssl3 postgresql-client && rm -rf /var/lib/apt/lists/*

# 复制所有 package.json
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

# 安装所有依赖
RUN npm install --workspaces

# 全局安装 Prisma CLI
RUN npm install -g prisma

# 复制所有源代码
COPY . .

# 生成 Prisma 客户端（仅生成客户端，不执行迁移）
RUN npx prisma generate --schema=./apps/api/prisma/schema.prisma

# 构建 API
WORKDIR /app/apps/api
RUN npm run build

WORKDIR /app

EXPOSE 3000

# 复制启动脚本
COPY start.sh /start.sh
RUN chmod +x /start.sh

# 启动 API server（先执行数据库迁移）
CMD ["/start.sh"]
