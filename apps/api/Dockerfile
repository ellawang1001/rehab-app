FROM node:20-alpine

WORKDIR /app

# 安装依赖
COPY package.json ./
RUN npm install

# 复制源码
COPY . .

# 生成 Prisma 客户端
RUN npm run db:generate

# 构建
RUN npm run build

EXPOSE 3001

CMD ["npm", "run", "start"]
