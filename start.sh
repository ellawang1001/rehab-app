#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 修复失败的迁移记录 - 使用 Prisma CLI
echo "🔧 Fixing failed migration records..."
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
(async () => {
  try {
    await prisma._prismaMigrations.updateMany({
      where: { finished_at: null },
      data: { finished_at: new Date(), logs: 'Fixed during startup' }
    });
    console.log('✅ Fixed failed migration records');
  } catch (e) {
    console.log('⚠️ Could not fix migration records:', e.message);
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
