-- 清理失败的 Prisma 迁移记录
DELETE FROM "_prisma_migrations" WHERE finished_at IS NULL;
