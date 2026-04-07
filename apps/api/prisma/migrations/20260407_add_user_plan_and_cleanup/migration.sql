-- CreateTable
CREATE TABLE IF NOT EXISTS "UserPlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "planType" "PlanType" NOT NULL,
    "templateId" TEXT NOT NULL,
    "status" "PlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "isCustomized" BOOLEAN NOT NULL DEFAULT false,
    "startDate" TIMESTAMP(3) NOT NULL,
    "currentWeek" INTEGER NOT NULL DEFAULT 1,
    "expectedEndDate" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "surgeryDate" TIMESTAMP(3),

    CONSTRAINT "UserPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "DailyCheckin" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userPlanId" TEXT NOT NULL,
    "scheduledDate" DATE NOT NULL,
    "status" "CheckinStatus" NOT NULL,
    "notes" TEXT,
    "rating" INTEGER,
    "painLevel" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyCheckin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "UserRecoveryLevel" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userPlanId" TEXT,
    "level" INTEGER NOT NULL,
    "maxRom" INTEGER,
    "currentRom" INTEGER,
    "painLevel" INTEGER,
    "notes" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserRecoveryLevel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "UserNotificationPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emailCheckinReminder" BOOLEAN NOT NULL DEFAULT true,
    "emailPlanComplete" BOOLEAN NOT NULL DEFAULT true,
    "emailWeeklySummary" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserNotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "RehabTemplateDescription" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RehabTemplateDescription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UserPlan_userId_idx" ON "UserPlan"("userId");
CREATE INDEX IF NOT EXISTS "UserPlan_planType_idx" ON "UserPlan"("planType");
CREATE INDEX IF NOT EXISTS "UserPlan_status_idx" ON "UserPlan"("status");
CREATE INDEX IF NOT EXISTS "UserPlan_startDate_idx" ON "UserPlan"("startDate");
CREATE INDEX IF NOT EXISTS "UserPlan_userId_planType_status_idx" ON "UserPlan"("userId", "planType", "status");
CREATE INDEX IF NOT EXISTS "UserPlan_userId_completedAt_idx" ON "UserPlan"("userId", "completedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DailyCheckin_scheduledDate_idx" ON "DailyCheckin"("scheduledDate");
CREATE INDEX IF NOT EXISTS "DailyCheckin_status_idx" ON "DailyCheckin"("status");
CREATE INDEX IF NOT EXISTS "DailyCheckin_userId_idx" ON "DailyCheckin"("userId");
CREATE INDEX IF NOT EXISTS "DailyCheckin_userId_scheduledDate_status_idx" ON "DailyCheckin"("userId", "scheduledDate", "status");
CREATE INDEX IF NOT EXISTS "DailyCheckin_userId_status_scheduledDate_idx" ON "DailyCheckin"("userId", "status", "scheduledDate");
CREATE UNIQUE INDEX IF NOT EXISTS "DailyCheckin_userId_userPlanId_scheduledDate_key" ON "DailyCheckin"("userId", "userPlanId", "scheduledDate");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UserRecoveryLevel_userId_idx" ON "UserRecoveryLevel"("userId");
CREATE INDEX IF NOT EXISTS "UserRecoveryLevel_userPlanId_idx" ON "UserRecoveryLevel"("userPlanId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "UserNotificationPreference_userId_key" ON "UserNotificationPreference"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RehabTemplateDescription_sortOrder_idx" ON "RehabTemplateDescription"("sortOrder");
CREATE INDEX IF NOT EXISTS "RehabTemplateDescription_templateId_idx" ON "RehabTemplateDescription"("templateId");

-- AddForeignKey
ALTER TABLE "UserPlan" ADD CONSTRAINT "UserPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserPlan" ADD CONSTRAINT "UserPlan_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "RehabTemplate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "DailyCheckin" ADD CONSTRAINT "DailyCheckin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DailyCheckin" ADD CONSTRAINT "DailyCheckin_userPlanId_fkey" FOREIGN KEY ("userPlanId") REFERENCES "UserPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserRecoveryLevel" ADD CONSTRAINT "UserRecoveryLevel_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserRecoveryLevel" ADD CONSTRAINT "UserRecoveryLevel_userPlanId_fkey" FOREIGN KEY ("userPlanId") REFERENCES "UserPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "UserNotificationPreference" ADD CONSTRAINT "UserNotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RehabTemplateDescription" ADD CONSTRAINT "RehabTemplateDescription_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "RehabTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
