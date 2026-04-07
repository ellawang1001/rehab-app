#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 清理失败的迁移记录 - 使用 npx prisma db execute
echo "🔧 Cleaning up failed migration records..."
npx prisma db execute --script ./apps/api/prisma/migrations/cleanup_migrations.sql --schema=./apps/api/prisma/schema.prisma 2>/dev/null || echo "⚠️ Could not clean migration records"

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
