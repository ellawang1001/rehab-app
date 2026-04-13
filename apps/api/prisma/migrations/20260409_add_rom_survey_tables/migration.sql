-- AlterTable
ALTER TABLE "RehabTemplate"
  ADD COLUMN "bodyPart" TEXT,
  ADD COLUMN "standardImageZh" TEXT,
  ADD COLUMN "standardImageEn" TEXT,
  ADD COLUMN "recoveryLevel" DOUBLE PRECISION NOT NULL DEFAULT 0.0;

-- CreateTable
CREATE TABLE "UserRomMeasurement" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "userPlanId" TEXT NOT NULL,
  "week" INTEGER NOT NULL,
  "bodyPart" TEXT NOT NULL,
  "item" TEXT NOT NULL,
  "value" DOUBLE PRECISION NOT NULL,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "UserRomMeasurement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserBaselineSurvey" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "userPlanId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "age" INTEGER NOT NULL,
  "gender" TEXT NOT NULL,
  "surgeryType" TEXT NOT NULL,
  "surgeryDate" TIMESTAMP(3) NOT NULL,
  "weeksPostop" INTEGER NOT NULL,
  "city" TEXT NOT NULL,
  "occupation" TEXT,
  "contact" TEXT,
  "confidenceT0" INTEGER NOT NULL,
  "worryT0" INTEGER NOT NULL,
  "difficultyT0" INTEGER NOT NULL,
  "maxBarrierMulti" TEXT[],
  "maxBarrierText" TEXT,
  "weeklyVisits" INTEGER NOT NULL,
  "costPerVisit" INTEGER NOT NULL,
  "insuranceRate" INTEGER NOT NULL,
  "travelTime" INTEGER NOT NULL,
  "transportCost" INTEGER NOT NULL,
  "needLeave" BOOLEAN NOT NULL,

  CONSTRAINT "UserBaselineSurvey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserFinalSurvey" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "userPlanId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "vasPainT1" INTEGER NOT NULL,
  "improvementLevel" TEXT NOT NULL,
  "confidenceT1" INTEGER NOT NULL,
  "worryT1" INTEGER NOT NULL,
  "difficultyT1" INTEGER NOT NULL,
  "confidenceChange" TEXT,
  "worryChange" TEXT,
  "susQ1" INTEGER NOT NULL DEFAULT 0,
  "susQ2" INTEGER NOT NULL DEFAULT 0,
  "susQ3" INTEGER NOT NULL DEFAULT 0,
  "susQ4" INTEGER NOT NULL DEFAULT 0,
  "susQ5" INTEGER NOT NULL DEFAULT 0,
  "susQ6" INTEGER NOT NULL DEFAULT 0,
  "susQ7" INTEGER NOT NULL DEFAULT 0,
  "susQ8" INTEGER NOT NULL DEFAULT 0,
  "susQ9" INTEGER NOT NULL DEFAULT 0,
  "susQ10" INTEGER NOT NULL DEFAULT 0,
  "susTotal" DOUBLE PRECISION,
  "savedVisits" INTEGER NOT NULL,
  "savedTime" INTEGER NOT NULL,
  "savedMoney" INTEGER NOT NULL,
  "withoutApp" TEXT,
  "nps" INTEGER NOT NULL,
  "openBefore" TEXT,
  "openHelpful" TEXT,
  "familyObservation" TEXT,
  "openSuggestion" TEXT,
  "openContinue" TEXT,

  CONSTRAINT "UserFinalSurvey_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserRomMeasurement_userPlanId_week_bodyPart_item_key" ON "UserRomMeasurement"("userPlanId", "week", "bodyPart", "item");

-- CreateIndex
CREATE UNIQUE INDEX "UserBaselineSurvey_userPlanId_key" ON "UserBaselineSurvey"("userPlanId");

-- CreateIndex
CREATE UNIQUE INDEX "UserFinalSurvey_userPlanId_key" ON "UserFinalSurvey"("userPlanId");

-- CreateIndex
CREATE INDEX "UserRomMeasurement_userId_idx" ON "UserRomMeasurement"("userId");

-- CreateIndex
CREATE INDEX "UserRomMeasurement_userPlanId_idx" ON "UserRomMeasurement"("userPlanId");

-- CreateIndex
CREATE INDEX "UserRomMeasurement_week_idx" ON "UserRomMeasurement"("week");

-- CreateIndex
CREATE INDEX "UserBaselineSurvey_userId_idx" ON "UserBaselineSurvey"("userId");

-- CreateIndex
CREATE INDEX "UserBaselineSurvey_userPlanId_idx" ON "UserBaselineSurvey"("userPlanId");

-- CreateIndex
CREATE INDEX "UserFinalSurvey_userId_idx" ON "UserFinalSurvey"("userId");

-- CreateIndex
CREATE INDEX "UserFinalSurvey_userPlanId_idx" ON "UserFinalSurvey"("userPlanId");

-- AddForeignKey
ALTER TABLE "UserRomMeasurement" ADD CONSTRAINT "UserRomMeasurement_userPlanId_fkey" FOREIGN KEY ("userPlanId") REFERENCES "UserPlan"("id") ON DELETE CASCADE;

-- AddForeignKey
ALTER TABLE "UserRomMeasurement" ADD CONSTRAINT "UserRomMeasurement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;

-- AddForeignKey
ALTER TABLE "UserBaselineSurvey" ADD CONSTRAINT "UserBaselineSurvey_userPlanId_fkey" FOREIGN KEY ("userPlanId") REFERENCES "UserPlan"("id") ON DELETE CASCADE;

-- AddForeignKey
ALTER TABLE "UserBaselineSurvey" ADD CONSTRAINT "UserBaselineSurvey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFinalSurvey" ADD CONSTRAINT "UserFinalSurvey_userPlanId_fkey" FOREIGN KEY ("userPlanId") REFERENCES "UserPlan"("id") ON DELETE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFinalSurvey" ADD CONSTRAINT "UserFinalSurvey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;
