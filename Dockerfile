# Railway 部署 Dockerfile (v8 - absolute path)
FROM node:20-alpine

WORKDIR /app

# 复制 package.json 并安装依赖
COPY package.json package-lock.json* ./
RUN npm install

# 复制所有源代码
COPY . .

# 生成 Prisma 客户端 (使用绝对路径)
RUN /app/node_modules/.bin/prisma generate --schema=/app/apps/api/prisma/schema.prisma

# 构建 API
WORKDIR /app/apps/api
RUN npm run build

WORKDIR /app

EXPOSE 3000

CMD ["node", "apps/api/dist/index.js"]
