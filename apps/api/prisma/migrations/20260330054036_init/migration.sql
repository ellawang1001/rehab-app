-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "Language" AS ENUM ('ZH', 'EN');

-- CreateEnum
CREATE TYPE "ExerciseType" AS ENUM ('REHAB', 'FITNESS');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "PlanType" AS ENUM ('REHAB', 'FITNESS');

-- CreateEnum
CREATE TYPE "CheckinStatus" AS ENUM ('COMPLETED', 'SKIPPED', 'MISSED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('EMAIL_CHECKIN_REMINDER', 'EMAIL_PLAN_COMPLETE', 'EMAIL_WEEKLY_SUMMARY');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "languagePreference" "Language" NOT NULL DEFAULT 'ZH',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastLoginAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Exercise" (
    "id" TEXT NOT NULL,
    "nameZh" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "type" "ExerciseType" NOT NULL,
    "category" TEXT NOT NULL,
    "descriptionZh" TEXT NOT NULL,
    "descriptionEn" TEXT NOT NULL,
    "instructionsZh" TEXT,
    "instructionsEn" TEXT,
    "mediaUrl" TEXT,
    "videoUrl" TEXT,
    "videoDuration" INTEGER,
    "videoThumbnail" TEXT,
    "targetMuscles" JSONB,
    "equipmentNeeded" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "Exercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RehabPhase" (
    "id" TEXT NOT NULL,
    "nameZh" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "startWeek" INTEGER NOT NULL,
    "endWeek" INTEGER NOT NULL,
    "descriptionZh" TEXT,
    "descriptionEn" TEXT,
    "precautionsZh" TEXT,
    "precautionsEn" TEXT,

    CONSTRAINT "RehabPhase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RehabTemplate" (
    "id" TEXT NOT NULL,
    "nameZh" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "surgeryType" TEXT NOT NULL,
    "descriptionZh" TEXT,
    "descriptionEn" TEXT,
    "totalWeeks" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "RehabTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RehabTemplateExercise" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "phaseId" TEXT NOT NULL,
    "dailyFrequencyZh" TEXT,
    "dailyFrequencyEn" TEXT,
    "setsRepsZh" TEXT,
    "setsRepsEn" TEXT,
    "durationSeconds" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "RehabTemplateExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FitnessTemplate" (
    "id" TEXT NOT NULL,
    "nameZh" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "difficulty" "Difficulty" NOT NULL,
    "descriptionZh" TEXT,
    "descriptionEn" TEXT,
    "totalWeeks" INTEGER NOT NULL,
    "sessionsPerWeek" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "FitnessTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FitnessTemplateExercise" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "weekNumber" INTEGER NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "sets" INTEGER,
    "reps" TEXT,
    "weightPercent" DOUBLE PRECISION,
    "restSeconds" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FitnessTemplateExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Surgery" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "surgeryType" TEXT NOT NULL,
    "surgeryDate" TIMESTAMP(3) NOT NULL,
    "hospital" TEXT,
    "surgeon" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Surgery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserRehabPlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "surgeryId" TEXT,
    "templateId" TEXT NOT NULL,
    "status" "PlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "isCustomized" BOOLEAN NOT NULL DEFAULT false,
    "startDate" TIMESTAMP(3) NOT NULL,
    "currentWeek" INTEGER NOT NULL DEFAULT 1,
    "expectedEndDate" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserRehabPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserFitnessPlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "status" "PlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "isCustomized" BOOLEAN NOT NULL DEFAULT false,
    "startDate" TIMESTAMP(3) NOT NULL,
    "currentWeek" INTEGER NOT NULL DEFAULT 1,
    "expectedEndDate" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserFitnessPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPlanExercise" (
    "id" TEXT NOT NULL,
    "userPlanId" TEXT NOT NULL,
    "planType" "PlanType" NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "customNameZh" TEXT,
    "customNameEn" TEXT,
    "customVideoUrl" TEXT,
    "sets" INTEGER,
    "reps" TEXT,
    "frequency" TEXT,
    "notes" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserPlanExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserCheckin" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "planType" "PlanType" NOT NULL,
    "planId" TEXT NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "checkinDate" TIMESTAMP(3),
    "status" "CheckinStatus" NOT NULL DEFAULT 'MISSED',
    "notes" TEXT,
    "rating" INTEGER,
    "painLevel" INTEGER,
    "mediaUrls" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserCheckin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "planType" "PlanType",
    "planId" TEXT,
    "triggerReason" TEXT,
    "sentAt" TIMESTAMP(3),
    "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "Exercise_type_idx" ON "Exercise"("type");

-- CreateIndex
CREATE INDEX "Exercise_category_idx" ON "Exercise"("category");

-- CreateIndex
CREATE INDEX "Exercise_isActive_idx" ON "Exercise"("isActive");

-- CreateIndex
CREATE INDEX "RehabPhase_startWeek_endWeek_idx" ON "RehabPhase"("startWeek", "endWeek");

-- CreateIndex
CREATE INDEX "RehabTemplate_surgeryType_idx" ON "RehabTemplate"("surgeryType");

-- CreateIndex
CREATE INDEX "RehabTemplate_isActive_idx" ON "RehabTemplate"("isActive");

-- CreateIndex
CREATE INDEX "RehabTemplateExercise_templateId_idx" ON "RehabTemplateExercise"("templateId");

-- CreateIndex
CREATE INDEX "RehabTemplateExercise_phaseId_idx" ON "RehabTemplateExercise"("phaseId");

-- CreateIndex
CREATE UNIQUE INDEX "RehabTemplateExercise_templateId_exerciseId_phaseId_key" ON "RehabTemplateExercise"("templateId", "exerciseId", "phaseId");

-- CreateIndex
CREATE INDEX "FitnessTemplate_difficulty_idx" ON "FitnessTemplate"("difficulty");

-- CreateIndex
CREATE INDEX "FitnessTemplate_isActive_idx" ON "FitnessTemplate"("isActive");

-- CreateIndex
CREATE INDEX "FitnessTemplateExercise_templateId_idx" ON "FitnessTemplateExercise"("templateId");

-- CreateIndex
CREATE INDEX "FitnessTemplateExercise_weekNumber_dayNumber_idx" ON "FitnessTemplateExercise"("weekNumber", "dayNumber");

-- CreateIndex
CREATE INDEX "Surgery_userId_idx" ON "Surgery"("userId");

-- CreateIndex
CREATE INDEX "Surgery_surgeryDate_idx" ON "Surgery"("surgeryDate");

-- CreateIndex
CREATE INDEX "UserRehabPlan_userId_idx" ON "UserRehabPlan"("userId");

-- CreateIndex
CREATE INDEX "UserRehabPlan_status_idx" ON "UserRehabPlan"("status");

-- CreateIndex
CREATE INDEX "UserRehabPlan_startDate_idx" ON "UserRehabPlan"("startDate");

-- CreateIndex
CREATE INDEX "UserFitnessPlan_userId_idx" ON "UserFitnessPlan"("userId");

-- CreateIndex
CREATE INDEX "UserFitnessPlan_status_idx" ON "UserFitnessPlan"("status");

-- CreateIndex
CREATE INDEX "UserFitnessPlan_startDate_idx" ON "UserFitnessPlan"("startDate");

-- CreateIndex
CREATE INDEX "UserPlanExercise_userPlanId_idx" ON "UserPlanExercise"("userPlanId");

-- CreateIndex
CREATE INDEX "UserPlanExercise_planType_idx" ON "UserPlanExercise"("planType");

-- CreateIndex
CREATE INDEX "UserCheckin_userId_idx" ON "UserCheckin"("userId");

-- CreateIndex
CREATE INDEX "UserCheckin_planId_idx" ON "UserCheckin"("planId");

-- CreateIndex
CREATE INDEX "UserCheckin_scheduledDate_idx" ON "UserCheckin"("scheduledDate");

-- CreateIndex
CREATE INDEX "UserCheckin_status_idx" ON "UserCheckin"("status");

-- CreateIndex
CREATE INDEX "Notification_userId_idx" ON "Notification"("userId");

-- CreateIndex
CREATE INDEX "Notification_status_idx" ON "Notification"("status");

-- CreateIndex
CREATE INDEX "Notification_createdAt_idx" ON "Notification"("createdAt");

-- AddForeignKey
ALTER TABLE "Exercise" ADD CONSTRAINT "Exercise_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RehabTemplate" ADD CONSTRAINT "RehabTemplate_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RehabTemplateExercise" ADD CONSTRAINT "RehabTemplateExercise_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "RehabTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RehabTemplateExercise" ADD CONSTRAINT "RehabTemplateExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RehabTemplateExercise" ADD CONSTRAINT "RehabTemplateExercise_phaseId_fkey" FOREIGN KEY ("phaseId") REFERENCES "RehabPhase"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FitnessTemplate" ADD CONSTRAINT "FitnessTemplate_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FitnessTemplateExercise" ADD CONSTRAINT "FitnessTemplateExercise_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "FitnessTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FitnessTemplateExercise" ADD CONSTRAINT "FitnessTemplateExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Surgery" ADD CONSTRAINT "Surgery_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserRehabPlan" ADD CONSTRAINT "UserRehabPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserRehabPlan" ADD CONSTRAINT "UserRehabPlan_surgeryId_fkey" FOREIGN KEY ("surgeryId") REFERENCES "Surgery"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserRehabPlan" ADD CONSTRAINT "UserRehabPlan_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "RehabTemplate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFitnessPlan" ADD CONSTRAINT "UserFitnessPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFitnessPlan" ADD CONSTRAINT "UserFitnessPlan_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "FitnessTemplate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPlanExercise" ADD CONSTRAINT "UserPlanExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPlanExercise" ADD CONSTRAINT "plan_exercise_rehab_plan_fkey" FOREIGN KEY ("userPlanId") REFERENCES "UserRehabPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPlanExercise" ADD CONSTRAINT "plan_exercise_fitness_plan_fkey" FOREIGN KEY ("userPlanId") REFERENCES "UserFitnessPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCheckin" ADD CONSTRAINT "UserCheckin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCheckin" ADD CONSTRAINT "UserCheckin_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCheckin" ADD CONSTRAINT "checkin_rehab_plan_fkey" FOREIGN KEY ("planId") REFERENCES "UserRehabPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCheckin" ADD CONSTRAINT "checkin_fitness_plan_fkey" FOREIGN KEY ("planId") REFERENCES "UserFitnessPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
