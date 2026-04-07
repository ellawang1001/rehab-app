#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 尝试解决失败的迁移
echo "🔧 Resolving failed migrations..."
npx prisma migrate resolve --applied "20260403120000_remove_exercise_category" --schema=./apps/api/prisma/schema.prisma 2>/dev/null || echo "⚠️ Could not resolve migration"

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
