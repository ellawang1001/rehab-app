-- 修复失败的迁移记录
-- 将失败的迁移标记为已完成

UPDATE "_prisma_migrations"
SET
  finished_at = NOW(),
  logs = 'Migration completed manually'
WHERE
  finished_at IS NULL
  AND name = '20260403120000_remove_exercise_category';
