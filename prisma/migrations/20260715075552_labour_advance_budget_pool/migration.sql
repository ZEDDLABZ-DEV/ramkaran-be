-- DropForeignKey
ALTER TABLE "LabourAdvance" DROP CONSTRAINT "LabourAdvance_budgetExpenseId_fkey";

-- DropForeignKey
ALTER TABLE "LabourAdvance" DROP CONSTRAINT "LabourAdvance_siteExpenseId_fkey";

-- DropIndex
DROP INDEX "LabourAdvance_budgetExpenseId_key";

-- DropIndex
DROP INDEX "LabourAdvance_siteExpenseId_key";

-- AlterTable
ALTER TABLE "BudgetExpense" ADD COLUMN     "labourAdvanceId" TEXT;

-- AlterTable
ALTER TABLE "LabourAdvance" DROP COLUMN "budgetExpenseId",
DROP COLUMN "siteExpenseId";

-- AlterTable
ALTER TABLE "SiteExpense" ADD COLUMN     "labourAdvanceId" TEXT;

-- CreateIndex
CREATE INDEX "BudgetExpense_labourAdvanceId_idx" ON "BudgetExpense"("labourAdvanceId");

-- CreateIndex
CREATE INDEX "SiteExpense_labourAdvanceId_idx" ON "SiteExpense"("labourAdvanceId");

-- AddForeignKey
ALTER TABLE "BudgetExpense" ADD CONSTRAINT "BudgetExpense_labourAdvanceId_fkey" FOREIGN KEY ("labourAdvanceId") REFERENCES "LabourAdvance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteExpense" ADD CONSTRAINT "SiteExpense_labourAdvanceId_fkey" FOREIGN KEY ("labourAdvanceId") REFERENCES "LabourAdvance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

