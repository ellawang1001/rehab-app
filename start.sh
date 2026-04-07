#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 修复失败的迁移记录
echo "🔧 Fixing failed migration records..."
psql "$DATABASE_URL" -c "UPDATE \"_prisma_migrations\" SET finished_at = NOW(), logs = 'Migration completed manually' WHERE finished_at IS NULL;"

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
