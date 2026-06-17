# Rehab/GymLog 部署 Dockerfile
#
# 支持两种部署环境：
# - 海外（Railway 等）：默认 docker build .  → 使用官方 npm/apt 源
# - 国内（阿里云等）：docker build --build-arg USE_CN_MIRROR=true .
#   → 使用阿里云 npm / Debian 镜像加速（国内拉取官方源慢甚至断连）
#
# USE_CN_MIRROR 仅影响**构建速度**，不影响最终镜像内容。

FROM node:20-bookworm

# Build-time toggle · 默认关闭（保持 Railway 现有行为）
ARG USE_CN_MIRROR=false

WORKDIR /app

# 条件性切换 Debian APT 源到阿里云（bookworm 的 sources 在 debian.sources）
# 然后安装 OpenSSL 3.0 和 PostgreSQL 客户端
RUN if [ "$USE_CN_MIRROR" = "true" ]; then \
      echo "==> Using Aliyun mirror for apt"; \
      sed -i 's|http://deb.debian.org|https://mirrors.aliyun.com|g; s|http://security.debian.org|https://mirrors.aliyun.com|g' /etc/apt/sources.list.d/debian.sources 2>/dev/null || \
      sed -i 's|http://deb.debian.org|https://mirrors.aliyun.com|g; s|http://security.debian.org|https://mirrors.aliyun.com|g' /etc/apt/sources.list 2>/dev/null || true; \
    fi && \
    apt-get update && apt-get install -y openssl libssl3 postgresql-client && rm -rf /var/lib/apt/lists/*

# 条件性切换 npm registry 到阿里云（国内安装速度 5-10 倍提升）
RUN if [ "$USE_CN_MIRROR" = "true" ]; then \
      echo "==> Using Aliyun mirror for npm"; \
      npm config set registry https://registry.npmmirror.com; \
    fi

# 复制所有 package.json
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

# 安装所有依赖
RUN npm install --workspaces

# 全局安装 Prisma CLI
RUN npm install -g prisma

# 缓存破坏：Railway BuildKit 不会因 .dockerignore 改动让下面的 COPY . . 失效，
# 导致旧的(无 lottie)源码层被复用。改下面这个值即可强制重新 COPY 源码（含 lottie 媒体）。
RUN echo "source-copy-rev=2026-06-17-media"

# 复制所有源代码
COPY . .

# 显式再 COPY 一次 lottie 媒体。Railway BuildKit 有时整层复用旧的 COPY . .（漏掉新增媒体），
# 这条独立 COPY 的缓存键 = lottie 文件内容哈希，能确保 68 个动图确实进镜像。
# （本地已验证当前 .dockerignore 下 lottie 在构建上下文中，不会 "not found"。）
COPY apps/api/uploads/lottie ./apps/api/uploads/lottie

# 构建 API（Prisma Client 由 build 脚本内 `prisma generate` 生成）
WORKDIR /app/apps/api
RUN npm run build

WORKDIR /app

EXPOSE 3000

# 复制启动脚本
COPY start.sh /start.sh
RUN chmod +x /start.sh

# 启动 API server（start.sh 处理 DB 迁移 + 启动）
CMD ["/start.sh"]
