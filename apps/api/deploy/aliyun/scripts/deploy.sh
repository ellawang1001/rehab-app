#!/usr/bin/env bash
# ============================================================
# GymLog API - 首次部署脚本（在阿里云服务器上执行）
# ============================================================
# 用途：从干净的 Ubuntu 22.04 服务器开始 → 跑起 API
# 用法：
#   ssh ubuntu@121.41.166.31
#   cd /opt/gymlog/apps/api/deploy/aliyun
#   bash scripts/deploy.sh
#
# 前置：
#   - 已 git clone 项目到 /opt/gymlog
#   - 已 cp .env.production.example .env.production && 填好所有占位
# ============================================================

set -euo pipefail

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[$(date +%H:%M:%S)]${NC} $*"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }
err() { echo -e "${RED}[ERROR]${NC} $*" >&2; }

# 切到部署目录（脚本所在位置的上一级）
cd "$(dirname "$0")/.."
DEPLOY_DIR="$(pwd)"
log "部署目录：$DEPLOY_DIR"

# ---------- Step 1: 检查环境 ----------
log "Step 1: 检查环境..."

if ! command -v docker &> /dev/null; then
    err "Docker 未安装。运行：curl -fsSL https://get.docker.com | sh"
    exit 1
fi

if ! docker compose version &> /dev/null; then
    err "Docker Compose plugin 未安装。运行：apt install -y docker-compose-plugin"
    exit 1
fi

if [ ! -f .env.production ]; then
    err ".env.production 不存在！"
    err "请先：cp .env.production.example .env.production && nano .env.production"
    exit 1
fi

# 硬性必填项（缺这些起不来）
required_vars=("POSTGRES_PASSWORD" "JWT_SECRET")
for var in "${required_vars[@]}"; do
    if grep -q "^${var}=___" .env.production 2>/dev/null; then
        err ".env.production 中 ${var} 还是占位值，请先填好"
        exit 1
    fi
done

# 软性建议项（不填也能起，但相关功能不可用）——OSS 用于图片上传，备案/落地页阶段可暂缺
optional_vars=("ALIYUN_OSS_ACCESS_KEY_ID" "ALIYUN_OSS_ACCESS_KEY_SECRET")
for var in "${optional_vars[@]}"; do
    if grep -q "^${var}=___" .env.production 2>/dev/null; then
        warn "${var} 仍是占位值——图片上传功能将不可用（落地页/备案不受影响，可日后补）"
    fi
done

log "✅ 环境检查通过"

# ---------- Step 2: 准备目录 ----------
log "Step 2: 准备目录..."
mkdir -p logs/nginx backups

# ---------- Step 3: 启用 HTTP-only nginx 配置 ----------
log "Step 3: 启用 HTTP-only nginx 配置（SSL 申请前的临时状态）..."
if [ -f nginx/conf.d/https.conf ]; then
    mv nginx/conf.d/https.conf nginx/conf.d/https.conf.disabled
    warn "已禁用 https.conf（等 init-ssl.sh 完成后再启用）"
fi

# ---------- Step 4: 拉镜像 + 构建 ----------
log "Step 4: 构建 API 镜像（首次约 3-5 分钟）..."
docker compose -f docker-compose.production.yml build api

log "Step 4.5: 拉取 postgres / nginx / certbot 镜像..."
docker compose -f docker-compose.production.yml pull postgres nginx certbot

# ---------- Step 5: 启动数据库 ----------
log "Step 5: 启动 PostgreSQL..."
docker compose -f docker-compose.production.yml up -d postgres

log "等待数据库 healthy..."
for i in {1..30}; do
    if docker compose -f docker-compose.production.yml ps postgres | grep -q "healthy"; then
        log "✅ 数据库已就绪"
        break
    fi
    sleep 2
done

# ---------- Step 6: 启动 API（会自动跑 prisma migrate deploy） ----------
log "Step 6: 启动 API..."
docker compose -f docker-compose.production.yml up -d api

log "等待 API 启动..."
sleep 8

# 检查 API 日志最后 30 行
log "API 启动日志："
docker compose -f docker-compose.production.yml logs --tail=30 api

# ---------- Step 7: 启动 nginx ----------
log "Step 7: 启动 nginx..."
docker compose -f docker-compose.production.yml up -d nginx

# ---------- Step 8: 健康检查 ----------
log "Step 8: 验证部署..."
sleep 3
if curl -fsS http://localhost/health &> /dev/null; then
    log "✅ 部署成功！本地 http://localhost/health 可访问"
else
    warn "⚠️ 本地健康检查失败，看日志排查："
    warn "    docker compose -f docker-compose.production.yml logs --tail=50"
fi

# ---------- 完成 ----------
echo ""
log "=========================================="
log "✅ 首次部署完成"
log "=========================================="
echo ""
echo "下一步："
echo "  1. 域名 api.gymlog.cn 解析到本机公网 IP"
echo "  2. 备案通过后，运行：bash scripts/init-ssl.sh"
echo "  3. SSL 申请成功后，重载 nginx："
echo "     docker compose -f docker-compose.production.yml exec nginx nginx -s reload"
echo ""
echo "常用命令："
echo "  查看日志：docker compose -f docker-compose.production.yml logs -f"
echo "  重启 API：docker compose -f docker-compose.production.yml restart api"
echo "  全停：    docker compose -f docker-compose.production.yml down"
