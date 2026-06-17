-- 运动恢复目录升级：纯增量、幂等（可重复执行）。
-- 只新增列/表/外键，不改动/删除任何现有数据或遗留表。
-- 因目标库（本地与生产）历史上由 db push/手工维护、已与迁移历史漂移，
-- 故本迁移设计为可用 `prisma db execute --file` 直接安全应用。

-- ── Exercise 新增列 ──
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "lottieUrl" TEXT;
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "bodyPart" TEXT;
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "workingMuscleZh" TEXT;
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "workingMuscleEn" TEXT;
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "postureZh" TEXT;
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "postureEn" TEXT;
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "precautionZh" TEXT;
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "precautionEn" TEXT;

-- ── RehabTemplate 新增列 ──
ALTER TABLE "RehabTemplate" ADD COLUMN IF NOT EXISTS "variantGroup" TEXT;
ALTER TABLE "RehabTemplate" ADD COLUMN IF NOT EXISTS "variantLabelZh" TEXT;
ALTER TABLE "RehabTemplate" ADD COLUMN IF NOT EXISTS "variantLabelEn" TEXT;
ALTER TABLE "RehabTemplate" ADD COLUMN IF NOT EXISTS "weekOffset" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "RehabTemplate" ADD COLUMN IF NOT EXISTS "disclaimerZh" TEXT;
ALTER TABLE "RehabTemplate" ADD COLUMN IF NOT EXISTS "disclaimerEn" TEXT;
ALTER TABLE "RehabTemplate" ADD COLUMN IF NOT EXISTS "sourceRef" TEXT;
ALTER TABLE "RehabTemplate" ADD COLUMN IF NOT EXISTS "verified" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS "RehabTemplate_variantGroup_idx" ON "RehabTemplate"("variantGroup");

-- ── RehabTemplateExercise 新增列 ──
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "phaseId" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "holdZh" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "holdEn" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "romTargetZh" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "romTargetEn" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "rangeLimitZh" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "rangeLimitEn" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "compensationZh" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "compensationEn" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "aiEvaluable" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "aiTargetAngle" TEXT;
ALTER TABLE "RehabTemplateExercise" ADD COLUMN IF NOT EXISTS "aiAngleDirection" TEXT;
CREATE INDEX IF NOT EXISTS "RehabTemplateExercise_phaseId_idx" ON "RehabTemplateExercise"("phaseId");

-- ── 新表 RehabContraindication ──
CREATE TABLE IF NOT EXISTS "RehabContraindication" (
  "id" TEXT NOT NULL,
  "templateId" TEXT NOT NULL,
  "movementZh" TEXT NOT NULL,
  "movementEn" TEXT NOT NULL,
  "noteZh" TEXT,
  "noteEn" TEXT,
  "startWeek" INTEGER,
  "endWeek" INTEGER,
  "severity" TEXT NOT NULL DEFAULT 'high',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RehabContraindication_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "RehabContraindication_templateId_idx" ON "RehabContraindication"("templateId");

-- ── 新表 RehabTemplatePhase ──
CREATE TABLE IF NOT EXISTS "RehabTemplatePhase" (
  "id" TEXT NOT NULL,
  "templateId" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "nameZh" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "weekLabel" TEXT,
  "startWeek" INTEGER,
  "endWeek" INTEGER,
  "goalsZh" TEXT,
  "goalsEn" TEXT,
  "precautionZh" TEXT,
  "precautionEn" TEXT,
  "progressionZh" TEXT,
  "progressionEn" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RehabTemplatePhase_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "RehabTemplatePhase_templateId_idx" ON "RehabTemplatePhase"("templateId");
CREATE INDEX IF NOT EXISTS "RehabTemplatePhase_sortOrder_idx" ON "RehabTemplatePhase"("sortOrder");

-- ── 外键（用 DO 块保证幂等）──
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RehabContraindication_templateId_fkey') THEN
    ALTER TABLE "RehabContraindication"
      ADD CONSTRAINT "RehabContraindication_templateId_fkey"
      FOREIGN KEY ("templateId") REFERENCES "RehabTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RehabTemplatePhase_templateId_fkey') THEN
    ALTER TABLE "RehabTemplatePhase"
      ADD CONSTRAINT "RehabTemplatePhase_templateId_fkey"
      FOREIGN KEY ("templateId") REFERENCES "RehabTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RehabTemplateExercise_phaseId_fkey') THEN
    ALTER TABLE "RehabTemplateExercise"
      ADD CONSTRAINT "RehabTemplateExercise_phaseId_fkey"
      FOREIGN KEY ("phaseId") REFERENCES "RehabTemplatePhase"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
