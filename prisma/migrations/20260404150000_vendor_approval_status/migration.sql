-- CreateEnum
CREATE TYPE "VendorApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "Vendor" ADD COLUMN "approvalStatus" "VendorApprovalStatus" NOT NULL DEFAULT 'APPROVED';
