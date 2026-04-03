# Railway 部署 Dockerfile (v7 - Prisma 7 compatible)
FROM node:20-alpine

WORKDIR /app

# 复制 package.json 并安装依赖
COPY package.json package-lock.json* ./
RUN npm install

# 复制所有源代码
COPY . .

# 生成 Prisma 客户端 (Prisma 7)
RUN cd apps/api && ../node_modules/.bin/prisma generate

# 构建 API
WORKDIR /app/apps/api
RUN npm run build

WORKDIR /app

EXPOSE 3000

CMD ["node", "apps/api/dist/index.js"]
