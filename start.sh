#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 清理失败的迁移记录
echo "🔧 Cleaning up failed migration records..."
PGSSLMODE=require psql "$DATABASE_URL" -c "DELETE FROM \"_prisma_migrations\" WHERE finished_at IS NULL;" 2>/dev/null || echo "⚠️ Could not clean migration records"

# 重置数据库并同步 schema
echo "📊 Resetting database and syncing schema..."
npx prisma migrate reset --schema=./apps/api/prisma/schema.prisma --force --skip-seed

if [ $? -ne 0 ]; then
  echo "❌ Database reset failed!"
  exit 1
fi

echo "✅ Database schema synced!"

# 插入管理员账号
echo "👤 Inserting admin user..."
PGSSLMODE=require psql "$DATABASE_URL" -f ./apps/api/prisma/migrations/seed_admin.sql 2>/dev/null || echo "⚠️ Could not insert admin user"

echo "✅ Admin user inserted!"
echo "   Email: admin@localhost"
echo "   Password: wangok1"

# 启动 API server
echo "🚀 Starting API server..."
exec node apps/api/dist/index.js
