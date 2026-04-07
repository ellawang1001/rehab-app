#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 清理失败的迁移记录 - 直接使用 psql
echo "🔧 Cleaning up failed migration records..."
PGSSLMODE=require psql "$DATABASE_URL" -c "DELETE FROM \"_prisma_migrations\" WHERE finished_at IS NULL;" 2>/dev/null || echo "⚠️ Could not clean migration records"

# 执行数据库迁移
echo "📊 Running database migrations..."
npx prisma migrate deploy --schema=./apps/api/prisma/schema.prisma

if [ $? -ne 0 ]; then
  echo "❌ Database migration failed!"
  exit 1
fi

echo "✅ Database migrations completed!"

# 启动 API server
echo "🚀 Starting API server..."
exec node apps/api/dist/index.js
