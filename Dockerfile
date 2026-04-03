# Railway 部署 Dockerfile (v10 - install prisma globally)
FROM node:20-alpine

WORKDIR /app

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
