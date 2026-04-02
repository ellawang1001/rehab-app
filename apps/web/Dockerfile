FROM node:20-alpine

WORKDIR /app

# 安装依赖
COPY package.json ./
RUN npm install

# 复制源码
COPY . .

# 开发模式：直接运行 dev，不构建
EXPOSE 3000

CMD ["npm", "run", "dev"]
