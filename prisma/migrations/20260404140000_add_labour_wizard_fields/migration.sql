-- CreateEnum
CREATE TYPE "LabourVerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "labours" ADD COLUMN "address" TEXT;
ALTER TABLE "labours" ADD COLUMN "age" INTEGER;
ALTER TABLE "labours" ADD COLUMN "gender" TEXT;
ALTER TABLE "labours" ADD COLUMN "aadhaarNumber" TEXT;
ALTER TABLE "labours" ADD COLUMN "aadhaarFrontUrl" TEXT;
ALTER TABLE "labours" ADD COLUMN "aadhaarBackUrl" TEXT;
ALTER TABLE "labours" ADD COLUMN "panNumber" TEXT;
ALTER TABLE "labours" ADD COLUMN "panFrontUrl" TEXT;
ALTER TABLE "labours" ADD COLUMN "panBackUrl" TEXT;
ALTER TABLE "labours" ADD COLUMN "rateDayShift" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "labours" ADD COLUMN "rateEveningShift" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "labours" ADD COLUMN "rateNightShift" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "labours" ADD COLUMN "rateLateNightShift" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "labours" ADD COLUMN "verificationStatus" "LabourVerificationStatus" NOT NULL DEFAULT 'APPROVED';
