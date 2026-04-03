-- AlterTable: Remove category column from Exercise
ALTER TABLE "Exercise" DROP COLUMN "category";
ALTER TABLE "Exercise" ALTER COLUMN "instructionsZh" DROP NOT NULL;
ALTER TABLE "Exercise" ALTER COLUMN "instructionsEn" DROP NOT NULL;
ALTER TABLE "Exercise" ALTER COLUMN "videoDuration" DROP NOT NULL;
ALTER TABLE "Exercise" ALTER COLUMN "videoThumbnail" DROP NOT NULL;
ALTER TABLE "Exercise" ALTER COLUMN "targetMuscles" DROP NOT NULL;
ALTER TABLE "Exercise" ALTER COLUMN "equipmentNeeded" DROP NOT NULL;
