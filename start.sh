#!/bin/bash

echo "🚀 Starting Rehab App API..."

# 检查数据库是否已初始化（通过检查是否存在 _prisma_migrations 表）
echo "🔍 Checking if database is initialized..."
PGSSLMODE=require psql "$DATABASE_URL" -t -c "SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '_prisma_migrations');" | grep -q 't'

if [ $? -eq 0 ]; then
  echo "✅ Database already exists, skipping initialization."
else
  echo "📦 Database not initialized, running setup..."

  # 使用 SQL 强制删除所有表，然后重新创建
  echo "🔄 Dropping all tables..."
  PGSSLMODE=require psql "$DATABASE_URL" << 'EOF'
  -- 删除所有表（按依赖顺序）
  DROP TABLE IF EXISTS "UserCheckin" CASCADE;
  DROP TABLE IF EXISTS "DailyCheckin" CASCADE;
  DROP TABLE IF EXISTS "UserPlanExercise" CASCADE;
  DROP TABLE IF EXISTS "UserRecoveryLevel" CASCADE;
  DROP TABLE IF EXISTS "UserNotificationPreference" CASCADE;
  DROP TABLE IF EXISTS "RehabTemplateDescription" CASCADE;
  DROP TABLE IF EXISTS "RehabTemplateExercise" CASCADE;
  DROP TABLE IF EXISTS "FitnessTemplateExercise" CASCADE;
  DROP TABLE IF EXISTS "UserPlan" CASCADE;
  DROP TABLE IF EXISTS "RehabTemplate" CASCADE;
  DROP TABLE IF EXISTS "FitnessTemplate" CASCADE;
  DROP TABLE IF EXISTS "Notification" CASCADE;
  DROP TABLE IF EXISTS "Exercise" CASCADE;
  DROP TABLE IF EXISTS "RehabPhase" CASCADE;
  DROP TABLE IF EXISTS "User" CASCADE;

  -- 删除所有枚举类型
  DROP TYPE IF EXISTS "PlanStatus_old" CASCADE;
  DROP TYPE IF EXISTS "CheckinStatus" CASCADE;
  DROP TYPE IF EXISTS "NotificationStatus" CASCADE;
  DROP TYPE IF EXISTS "NotificationType" CASCADE;
  DROP TYPE IF EXISTS "PlanType" CASCADE;
  DROP TYPE IF EXISTS "ExerciseType" CASCADE;
  DROP TYPE IF EXISTS "Difficulty" CASCADE;
  DROP TYPE IF EXISTS "Language" CASCADE;
  DROP TYPE IF EXISTS "Role" CASCADE;
EOF

  # 使用 db push 重新创建所有表
  echo "📊 Creating tables from schema..."
  npx prisma db push --schema=./apps/api/prisma/schema.prisma --accept-data-loss --force-reset

  if [ $? -ne 0 ]; then
    echo "❌ Database push failed!"
    exit 1
  fi

  echo "✅ Database tables created!"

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
fi

# 启动 API server
echo "🚀 Starting API server..."
exec node apps/api/dist/index.js
