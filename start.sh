#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 检查是否已存在 _prisma_migrations 表
echo "🔍 Checking database migration status..."
MIGRATION_TABLE_EXISTS=$(PGSSLMODE=require psql "$DATABASE_URL" -t -c "SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '_prisma_migrations');" | tr -d ' ')

if [ "$MIGRATION_TABLE_EXISTS" = "t" ]; then
  # 已有 migration 记录，使用 prisma migrate deploy
  echo "📊 Running database migrations..."
  npx prisma migrate deploy --schema=./apps/api/prisma/schema.prisma
else
  # 数据库有表但无 migration 记录（从之前的 db push 创建）
  # 使用 db push 同步 schema 到最新（不会破坏现有数据）
  echo "⚠️ No migration history found. Syncing schema with prisma db push..."
  npx prisma db push --schema=./apps/api/prisma/schema.prisma
fi

if [ $? -ne 0 ]; then
  echo "❌ Database sync failed!"
  exit 1
fi

echo "✅ Database schema synchronized!"

# 生成 Prisma Client
echo "🔄 Generating Prisma Client..."
npx prisma generate --schema=./apps/api/prisma/schema.prisma

if [ $? -ne 0 ]; then
  echo "❌ Prisma generate failed!"
  exit 1
fi

echo "✅ Prisma Client generated!"

# 导入 AI 教练种子数据（幂等操作，已存在的数据不会重复插入）
echo "🌱 Running database seed for AI coach exercise configs..."
npx prisma db seed --schema=./apps/api/prisma/schema.prisma

if [ $? -ne 0 ]; then
  echo "⚠️ Database seed failed! Continuing without seed data..."
fi

echo "✅ AI coach configs seeded!"

# 启动 API server
echo "🚀 Starting API server..."
exec node apps/api/dist/index.js
