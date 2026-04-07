-- 修复 Prisma 迁移历史表中的失败记录
-- 在 Railway PostgreSQL 控制台中执行此 SQL

-- 1. 查看所有迁移状态
SELECT * FROM "_prisma_migrations" ORDER BY started_at DESC;

-- 2. 删除失败的迁移记录（让 Prisma 重新应用）
DELETE FROM "_prisma_migrations" WHERE finished_at IS NULL;

-- 3. 如果上面不行，标记所有未完成的迁移为已完成
-- UPDATE "_prisma_migrations" SET finished_at = NOW(), logs = 'Manually fixed' WHERE finished_at IS NULL;
