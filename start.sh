#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 运行 Prisma migrate 来增量更新数据库（不会破坏现有数据）
echo "📊 Running database migrations..."
npx prisma migrate deploy --schema=./apps/api/prisma/schema.prisma

if [ $? -ne 0 ]; then
  echo "❌ Database migration failed!"
  exit 1
fi

echo "✅ Database migrations completed!"

# 生成 Prisma Client
echo "🔄 Generating Prisma Client..."
npx prisma generate --schema=./apps/api/prisma/schema.prisma

if [ $? -ne 0 ]; then
  echo "❌ Prisma generate failed!"
  exit 1
fi

echo "✅ Prisma Client generated!"

# 启动 API server
echo "🚀 Starting API server..."
exec node apps/api/dist/index.js
