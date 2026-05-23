#!/usr/bin/env bash
# ============================================================
# GymLog API - SSL 证书申请脚本（Let's Encrypt + certbot）
# ============================================================
# 用途：备案通过 + 域名解析生效后，给 api.gymlog.cn 申请 HTTPS 证书
# 前置：
#   - api.gymlog.cn 已解析到本机公网 IP（用 dig api.gymlog.cn 验证）
#   - ICP 备案已通过（80 端口能正常对外服务）
#   - HTTP-only nginx 已启动（http-only.conf 生效）
#
# 用法：
#   bash scripts/init-ssl.sh
#
# 续期：
#   证书 90 天有效，已通过 cron 自动续期（见 README）
#   手动续期：bash scripts/init-ssl.sh --renew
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

DOMAIN="api.gymlog.cn"                      # API 子域（单独一张证书，lineage=api.gymlog.cn）
SITE_DOMAINS=(gymlog.cn www.gymlog.cn)      # 主域 + www（合并一张证书，lineage=gymlog.cn）
ALL_DOMAINS=("$DOMAIN" "${SITE_DOMAINS[@]}")
EMAIL="${LETSENCRYPT_EMAIL:-zhirwang@hotmail.com}"  # 证书续期通知邮箱
COMPOSE="docker compose -f docker-compose.production.yml"

# ---------- 模式 ----------
MODE="${1:-init}"

if [ "$MODE" = "--renew" ] || [ "$MODE" = "renew" ]; then
    log "续期模式..."
    $COMPOSE run --rm certbot renew --webroot -w /var/www/certbot --quiet
    $COMPOSE exec nginx nginx -s reload
    log "✅ 续期完成（如证书未到期会跳过）"
    exit 0
fi

# ---------- 初次申请 ----------
log "初次申请 SSL 证书：$DOMAIN"

# Step 1: 验证域名解析（三个域名都要解析到本机）
log "Step 1: 验证域名解析..."
LOCAL_IP=$(curl -s ifconfig.me || curl -s api.ipify.org)
for d in "${ALL_DOMAINS[@]}"; do
    RESOLVED_IP=$(dig +short "$d" | tail -n1)
    if [ -z "$RESOLVED_IP" ]; then
        err "$d 没有 A 记录，请先在阿里云 DNS 解析里添加（指向 $LOCAL_IP）"
        exit 1
    fi
    if [ "$RESOLVED_IP" != "$LOCAL_IP" ]; then
        warn "$d 解析 IP=$RESOLVED_IP，本机公网 IP=$LOCAL_IP，不一致"
        warn "如刚改完 DNS，可能还在缓存，等 5-10 分钟再试"
        read -p "继续？(y/N) " -n 1 -r
        echo
        [[ ! $REPLY =~ ^[Yy]$ ]] && exit 1
    else
        log "✅ $d → $RESOLVED_IP"
    fi
done

# Step 2: 验证 nginx 80 端口可达
log "Step 2: 验证 nginx 80 端口..."
if ! curl -fsS "http://${DOMAIN}/.well-known/acme-challenge/test" 2>&1 | grep -q "404\|test"; then
    # 写一个测试文件验证 webroot 挂载
    docker run --rm -v gymlog-certbot-www:/webroot alpine sh -c 'mkdir -p /webroot/.well-known/acme-challenge && echo "test" > /webroot/.well-known/acme-challenge/test'
    if ! curl -fsS "http://${DOMAIN}/.well-known/acme-challenge/test" 2>&1 | grep -q "test"; then
        err "$DOMAIN 80 端口的 ACME 路径不通"
        err "请确认："
        err "  1. nginx 容器在跑：docker ps | grep nginx"
        err "  2. http-only.conf 已启用"
        err "  3. 防火墙/安全组放行 80 端口"
        exit 1
    fi
fi
log "✅ ACME 路径可达"

# Step 3: 申请证书（两张：api 子域一张，主域+www 一张）
log "Step 3: 申请 Let's Encrypt 证书..."
log "  3a: $DOMAIN"
$COMPOSE run --rm certbot certonly \
    --webroot \
    -w /var/www/certbot \
    --email "$EMAIL" \
    --agree-tos \
    --no-eff-email \
    --domain "$DOMAIN" \
    --rsa-key-size 2048

log "  3b: ${SITE_DOMAINS[*]}（lineage=${SITE_DOMAINS[0]}）"
$COMPOSE run --rm certbot certonly \
    --webroot \
    -w /var/www/certbot \
    --email "$EMAIL" \
    --agree-tos \
    --no-eff-email \
    --cert-name "${SITE_DOMAINS[0]}" \
    $(printf -- '--domain %s ' "${SITE_DOMAINS[@]}") \
    --rsa-key-size 2048

# Step 4: 启用 HTTPS 配置
log "Step 4: 启用 HTTPS nginx 配置..."
if [ -f nginx/conf.d/https.conf.disabled ]; then
    mv nginx/conf.d/https.conf.disabled nginx/conf.d/https.conf
    log "https.conf 已启用"
fi
if [ -f nginx/conf.d/http-only.conf ]; then
    mv nginx/conf.d/http-only.conf nginx/conf.d/http-only.conf.disabled
    log "http-only.conf 已禁用（被 https.conf 里的 80→443 重定向取代）"
fi

# Step 5: 重载 nginx
log "Step 5: 重载 nginx..."
$COMPOSE exec nginx nginx -t
$COMPOSE exec nginx nginx -s reload

# Step 6: 验证 HTTPS
log "Step 6: 验证 HTTPS..."
sleep 2
if curl -fsS "https://${DOMAIN}/health" &> /dev/null; then
    log "✅ API HTTPS 正常：https://${DOMAIN}/health"
else
    warn "API HTTPS 验证失败，看 nginx 日志：$COMPOSE logs --tail=30 nginx"
fi
if curl -fsS "https://${SITE_DOMAINS[0]}/" &> /dev/null; then
    log "✅ 主域 HTTPS 正常：https://${SITE_DOMAINS[0]}/（落地页）"
else
    warn "主域 HTTPS 验证失败，看 nginx 日志：$COMPOSE logs --tail=30 nginx"
fi

# Step 7: 设置自动续期
log "Step 7: 设置 cron 自动续期..."
SCRIPT_PATH="$(cd "$(dirname "$0")" && pwd)/init-ssl.sh"
CRON_LINE="0 3 * * 1 cd $(dirname "$SCRIPT_PATH")/.. && bash $SCRIPT_PATH --renew >> logs/ssl-renew.log 2>&1"

# 检查是否已有 cron
if ! crontab -l 2>/dev/null | grep -F "$SCRIPT_PATH" > /dev/null; then
    (crontab -l 2>/dev/null; echo "$CRON_LINE") | crontab -
    log "✅ 已添加每周一凌晨 3 点自动续期"
else
    log "cron 已配置过，跳过"
fi

echo ""
log "=========================================="
log "✅ SSL 配置完成"
log "=========================================="
echo ""
echo "你的 API 现在可通过 HTTPS 访问："
echo "  https://${DOMAIN}/health"
echo ""
echo "证书信息："
echo "  $COMPOSE run --rm certbot certificates"
echo ""
