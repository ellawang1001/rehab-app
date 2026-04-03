# Railway 部署 Dockerfile (v18 - with seed)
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

# 全局安装 Prisma CLI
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

# 运行数据库迁移和种子脚本（清空旧数据后重新导入）
CMD ["sh", "-c", "npx prisma migrate deploy --schema=./apps/api/prisma/schema.prisma && echo 'DELETE FROM \"Exercise\"; DELETE FROM \"User\" WHERE role = '\"'\"'ADMIN'\"'\"';' | npx prisma db execute --stdin --schema=./apps/api/prisma/schema.prisma && npx tsx apps/api/prisma/seed.ts && node apps/api/dist/index.js"]
