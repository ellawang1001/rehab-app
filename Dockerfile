# Railway 部署 Dockerfile (v9 - monorepo install)
FROM node:20-alpine

WORKDIR /app

# 复制所有 package.json
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

# 安装所有依赖（包括 workspaces）
RUN npm install --workspaces

# 复制所有源代码
COPY . .

# 生成 Prisma 客户端
RUN /app/apps/api/node_modules/.bin/prisma generate

# 构建 API
WORKDIR /app/apps/api
RUN npm run build

WORKDIR /app

EXPOSE 3000

CMD ["node", "apps/api/dist/index.js"]
