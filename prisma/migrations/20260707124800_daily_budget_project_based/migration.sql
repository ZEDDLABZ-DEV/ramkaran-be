-- DropIndex
DROP INDEX "DailyBudget_supervisorId_date_key";

-- AlterTable (table is empty, so adding NOT NULL directly is safe)
ALTER TABLE "DailyBudget" ADD COLUMN "projectId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "DailyBudget_projectId_idx" ON "DailyBudget"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "DailyBudget_supervisorId_projectId_date_key" ON "DailyBudget"("supervisorId", "projectId", "date");

-- AddForeignKey
ALTER TABLE "DailyBudget" ADD CONSTRAINT "DailyBudget_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
