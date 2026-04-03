# Railway 部署 Dockerfile (v4 - correct prisma path)
FROM node:20-alpine

WORKDIR /app

# 复制 package.json
COPY package.json package-lock.json* ./

# 安装根目录依赖
RUN npm install

# 复制所有源代码
COPY . .

# 在 apps/api 目录生成 Prisma 客户端（使用根目录的 prisma）
WORKDIR /app/apps/api
RUN ../../node_modules/.bin/prisma generate

# 构建 API
RUN npm run build

# 返回根目录运行
WORKDIR /app

EXPOSE 3000

CMD ["node", "apps/api/dist/index.js"]
