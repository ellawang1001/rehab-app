#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 完全重置数据库（删除所有表和数据，然后重新创建）
echo "🔄 Resetting database completely..."
npx prisma migrate reset --schema=./apps/api/prisma/schema.prisma --force --skip-seed --skip-generate

if [ $? -ne 0 ]; then
  echo "❌ Database reset failed! Trying db push..."
  npx prisma db push --schema=./apps/api/prisma/schema.prisma --accept-data-loss --force-reset
  if [ $? -ne 0 ]; then
    echo "❌ Database sync failed!"
    exit 1
  fi
fi

echo "✅ Database reset complete!"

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
