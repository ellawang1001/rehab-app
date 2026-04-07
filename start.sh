#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 使用 Prisma CLI 直接执行 SQL 清理失败的迁移记录
echo "🔧 Cleaning up failed migration records..."
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
(async () => {
  try {
    // 删除所有未完成的迁移记录
    await prisma.\$executeRawUnsafe('DELETE FROM \"_prisma_migrations\" WHERE finished_at IS NULL');
    console.log('✅ Cleaned up failed migration records');
  } catch (e) {
    console.log('⚠️ Could not clean migration records:', e.message);
  } finally {
    await prisma.\$disconnect();
  }
})();
"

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
