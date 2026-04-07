#!/bin/bash
# ============================================
# 生产环境数据库重置脚本
# 用法：./scripts/reset_production.sh
# ============================================

set -e

echo "🔄 开始重置生产环境数据库..."

# 1. 使用 Prisma 完全重置数据库
echo "📦 运行 prisma migrate reset..."
npx prisma migrate reset --force --skip-seed

# 2. 应用所有迁移
echo "📦 应用数据库迁移..."
npx prisma migrate deploy

# 3. 生成 Prisma Client
echo "📦 生成 Prisma Client..."
npx prisma generate

# 4. 插入管理员账号
echo "📦 插入管理员账号..."
npx tsx scripts/seed-admin.ts

echo "✅ 数据库重置完成！"
echo "   管理员账号：admin@localhost"
echo "   密码：wangok1"
