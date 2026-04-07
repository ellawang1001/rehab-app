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

# 构建 API（不生成 Prisma Client）
WORKDIR /app/apps/api
RUN npm run build

WORKDIR /app

EXPOSE 3000

# 复制启动脚本
COPY start.sh /start.sh
RUN chmod +x /start.sh

# 启动 API server（运行时生成 Prisma Client 并同步数据库）
CMD ["/start.sh"]
