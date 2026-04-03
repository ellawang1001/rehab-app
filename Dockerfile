# Railway 部署 Dockerfile (v14 - buster repo for libssl1.1)
FROM node:20-slim

WORKDIR /app

# 添加 Debian Buster 源来获取 libssl1.1
RUN echo "deb http://deb.debian.org/debian buster main contrib non-free" > /etc/apt/sources.list.d/buster.list && \
    apt-get update && \
    apt-get install -y openssl libssl1.1 && \
    rm -rf /var/lib/apt/lists/*

# 复制所有 package.json
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

# 安装所有依赖
RUN npm install --workspaces

# 全局安装 Prisma CLI（使用项目版本）
RUN npm install -g prisma@5.7.1

# 复制所有源代码
COPY . .

# 生成 Prisma 客户端
RUN npx prisma generate --schema=./apps/api/prisma/schema.prisma

# 构建 API
WORKDIR /app/apps/api
RUN npm run build

WORKDIR /app

EXPOSE 3000

CMD ["node", "apps/api/dist/index.js"]
