#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 清理失败的迁移记录
echo "🔧 Cleaning up failed migration records..."
PGSSLMODE=require psql "$DATABASE_URL" -c "DELETE FROM \"_prisma_migrations\" WHERE finished_at IS NULL;" 2>/dev/null || echo "⚠️ Could not clean migration records"

# 同步数据库 schema（不创建迁移记录）
echo "📊 Syncing database schema..."
npx prisma db push --schema=./apps/api/prisma/schema.prisma --accept-data-loss --force-reset

if [ $? -ne 0 ]; then
  echo "❌ Database sync failed!"
  exit 1
fi

echo "✅ Database schema synced!"

# 启动 API server
echo "🚀 Starting API server..."
exec node apps/api/dist/index.js
