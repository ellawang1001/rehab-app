-- 忘记密码：User 增量加 reset 相关列（幂等，可安全重复应用）
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "resetCodeHash" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "resetCodeExpiry" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "resetCodeAttempts" INTEGER NOT NULL DEFAULT 0;
