# Railway 部署 Dockerfile (v6 - use local prisma binary)
FROM node:20-alpine

WORKDIR /app

# 复制 package.json
COPY package.json package-lock.json* ./

# 安装根目录依赖（包括 prisma）
RUN npm install

# 复制所有源代码
COPY . .

# 在根目录生成 Prisma 客户端（使用项目中的 prisma）
RUN ./node_modules/prisma/build/index.js generate --schema=./apps/api/prisma/schema.prisma

# 构建 API
WORKDIR /app/apps/api
RUN npm run build

# 返回根目录运行
WORKDIR /app

EXPOSE 3000

CMD ["node", "apps/api/dist/index.js"]
