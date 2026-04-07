#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 直接使用 db push 同步 schema（不依赖 migration 文件）
echo "📊 Syncing database schema..."
npx prisma db push --schema=./apps/api/prisma/schema.prisma --accept-data-loss

if [ $? -ne 0 ]; then
  echo "❌ Database sync failed!"
  exit 1
fi

echo "✅ Database schema synced!"

# 重新生成 Prisma Client 以匹配数据库 schema
echo "🔄 Regenerating Prisma Client..."
npx prisma generate --schema=./apps/api/prisma/schema.prisma

if [ $? -ne 0 ]; then
  echo "❌ Prisma generate failed!"
  exit 1
fi

echo "✅ Prisma Client regenerated!"

# 插入管理员账号
echo "👤 Inserting admin user..."
PGSSLMODE=require psql "$DATABASE_URL" -c "
INSERT INTO \"User\" (id, email, \"passwordHash\", name, role, \"languagePreference\", \"createdAt\", \"updatedAt\")
VALUES ('admin001', 'admin@localhost', '\$2a\$10\$XBXM9yv3cmL2/sXBY3Nk4uszU9AiNkDIo5PFwp.tQMMC/hdSpcCfa', 'Admin', 'ADMIN', 'ZH', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;
" 2>/dev/null || echo "⚠️ Could not insert admin user"

echo "✅ Admin user inserted!"
echo "   Email: admin@localhost"
echo "   Password: wangok1"

# 启动 API server
echo "🚀 Starting API server..."
exec node apps/api/dist/index.js
