-- CreateEnum
CREATE TYPE "AdvanceFundSource" AS ENUM ('DAILY_BUDGET', 'FUND_ALLOCATION');

-- AlterTable
ALTER TABLE "LabourAdvance" ADD COLUMN     "budgetExpenseId" TEXT,
ADD COLUMN     "fundedFrom" "AdvanceFundSource" NOT NULL,
ADD COLUMN     "siteExpenseId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "LabourAdvance_budgetExpenseId_key" ON "LabourAdvance"("budgetExpenseId");

-- CreateIndex
CREATE UNIQUE INDEX "LabourAdvance_siteExpenseId_key" ON "LabourAdvance"("siteExpenseId");

-- AddForeignKey
ALTER TABLE "LabourAdvance" ADD CONSTRAINT "LabourAdvance_budgetExpenseId_fkey" FOREIGN KEY ("budgetExpenseId") REFERENCES "BudgetExpense"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabourAdvance" ADD CONSTRAINT "LabourAdvance_siteExpenseId_fkey" FOREIGN KEY ("siteExpenseId") REFERENCES "SiteExpense"("id") ON DELETE SET NULL ON UPDATE CASCADE;

