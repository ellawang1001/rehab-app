-- 打卡排班用：每周训练次数（增量、幂等）
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "weeklyFrequency" INTEGER;
