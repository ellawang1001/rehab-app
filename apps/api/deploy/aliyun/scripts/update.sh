#!/usr/bin/env bash
# ============================================================
# GymLog API - 滚动更新脚本（部署新版本代码）
# ============================================================
# 用途：拉取最新代码 → 重新构建 API 镜像 → 重启 API（不影响 nginx/db）
# 用法：
#   ssh ubuntu@47.114.113.75
#   cd /opt/gymlog/apps/api/deploy/aliyun
#   bash scripts/update.sh
# ============================================================

set -euo pipefail

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log() { echo -e "${GREEN}[$(date +%H:%M:%S)]${NC} $*"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }
err() { echo -e "${RED}[ERROR]${NC} $*" >&2; }

cd "$(dirname "$0")/.."
DEPLOY_DIR="$(pwd)"
PROJECT_ROOT="$(cd ../../../../ && pwd)"

log "项目根：$PROJECT_ROOT"
log "部署目录：$DEPLOY_DIR"

# ---------- Step 1: 备份数据库 ----------
log "Step 1: 备份数据库..."
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="backups/db_${TIMESTAMP}.sql.gz"
mkdir -p backups

if docker compose -f docker-compose.production.yml ps postgres | grep -q "Up"; then
    docker compose -f docker-compose.production.yml exec -T postgres \
        sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' \
        | gzip > "${BACKUP_FILE}"
    log "✅ 数据库已备份到 ${BACKUP_FILE}"

    # 只保留最近 14 个备份（粗略，按文件名排序）
    ls -1t backups/db_*.sql.gz 2>/dev/null | tail -n +15 | xargs -r rm
else
    warn "数据库未运行，跳过备份"
fi

# ---------- Step 2: 拉最新代码 ----------
log "Step 2: 拉最新代码..."
cd "$PROJECT_ROOT"
git fetch origin
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
git pull origin "$CURRENT_BRANCH"
NEW_SHA=$(git rev-parse --short HEAD)
log "已更新到 $CURRENT_BRANCH @ $NEW_SHA"

# ---------- Step 3: 重新构建 API 镜像 ----------
cd "$DEPLOY_DIR"
log "Step 3: 重新构建 API 镜像..."
docker compose -f docker-compose.production.yml build api

# ---------- Step 4: 滚动重启 API ----------
log "Step 4: 滚动重启 API..."
docker compose -f docker-compose.production.yml up -d --no-deps api

log "等待 API 启动..."
sleep 6

# ---------- Step 5: 健康检查 ----------
log "Step 5: 健康检查..."
for i in {1..10}; do
    if docker compose -f docker-compose.production.yml exec -T api \
        wget -qO- http://localhost:3001/health &> /dev/null; then
        log "✅ API 健康"
        break
    fi
    if [ "$i" -eq 10 ]; then
        err "❌ API 健康检查失败，查看日志："
        docker compose -f docker-compose.production.yml logs --tail=50 api
        err ""
        err "如需回滚：git reset --hard HEAD~1 && bash scripts/update.sh"
        exit 1
    fi
    sleep 2
done

# ---------- Step 6: 清理悬挂镜像 ----------
log "Step 6: 清理无用镜像..."
docker image prune -f

log "=========================================="
log "✅ 更新完成（$NEW_SHA）"
log "=========================================="
