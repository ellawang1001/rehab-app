#!/bin/bash

echo "🚀 Starting Rehab App API..."

# ────────────────────────────────────────────────────────────────
# Provisioning guard: use Prisma to detect whether the database is initialized.
#   YES = initialized; NO / NO_TABLE / ERR = do not initialize automatically.
#   Production startup never rebuilds or resets a database.
# ────────────────────────────────────────────────────────────────
echo "🔍 Checking provisioning state..."
DB_STATE=$(cd apps/api && npx tsx scripts/is-provisioned.ts 2>/dev/null | tail -1)
echo "   DB state: ${DB_STATE:-<empty>}"
if [ "$DB_STATE" = "NO" ] || [ "$DB_STATE" = "NO_TABLE" ]; then
  # Production safety: never initialize or reset a database during application
  # startup. db:setup:fresh contains --force-reset and requires a separate,
  # explicit manual decision.
  echo "Database is not provisioned. Refusing automatic initialization to protect existing data."
  exit 1
fi

# 到这里：YES（已初始化）或 ERR（查不了）—— 两种都不重建，绝不清库
if [ "$DB_STATE" = "YES" ]; then
  echo "✅ Already provisioned — normal startup (no wipe)."
else
  echo "⚠️ Could not determine DB state ('${DB_STATE}') → skipping rebuild (fail-safe, never wipe)."
fi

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
cd apps/api && npx tsx prisma/seed.ts
cd /app

if [ $? -ne 0 ]; then
  echo "⚠️ Database seed failed! Continuing without seed data..."
fi

echo "✅ AI coach configs seeded!"

# 收敛 AI 能力到「严格可测」集（非 HIP 且 aiEvaluable=yes，目标 25 个）。
# seed.ts 会把关联铺成宽集，这里数据驱动地裁回严格集；幂等，每次重启都校正。
echo "🎯 Pruning AI links to the strict set..."
cd apps/api && npx tsx scripts/prune-ai-to-strict.ts || echo "⚠️ prune-ai-to-strict failed (non-fatal)"
cd /app

# 上传 lottie 到对象存储（海外 Cloudinary / 中国 OSS）并把 lottieUrl 改成绝对地址。
# 幂等（已是绝对地址就跳过）；非致命（缺凭据不阻塞 API 启动，动图缺失但不崩，有容错）。
echo "🎞️ Uploading lottie media to object storage..."
cd apps/api && npx tsx scripts/upload-lottie.ts || echo "⚠️ upload-lottie failed (non-fatal)"
cd /app

# 确保 admin / app-review 账号存在且语言正确（幂等 upsert；非致命）
echo "👤 Ensuring admin / app-review accounts..."
cd apps/api && npx tsx scripts/seed-users.ts || echo "⚠️ seed-users failed (non-fatal)"
cd /app

# 计划名中性化（去手术/医疗术语）；幂等（已是新名则跳过）；非致命
echo "🏷️ Normalizing plan names..."
cd apps/api && npx tsx scripts/update-plan-names.ts || echo "⚠️ update-plan-names failed (non-fatal)"
cd /app

# 内容去医疗化 + 英文 polish（变体/禁忌/逐动作/sourceRef 等）；幂等；非致命
echo "🧹 De-medicalizing content text..."
cd apps/api && npx tsx scripts/update-content-text.ts || echo "⚠️ update-content-text failed (non-fatal)"
cd /app

# 启动 API server
echo "🚀 Starting API server..."
# Phase labels are data-backed rather than bundled in the mobile app. Keep existing
# catalog templates in sync on every Railway deployment; the script is idempotent
# and only updates RehabTemplatePhase.weekLabel.
echo "Synchronizing phase week labels..."
if ! ( cd apps/api && npm run sync:phase-week-labels -- --apply ); then
  echo "Phase week-label synchronization failed! Not starting API."
  exit 1
fi

exec node apps/api/dist/index.js
