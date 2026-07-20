-- CreateTable
CREATE TABLE "TaskProgressReport" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "description" TEXT NOT NULL,
    "hoursWorked" DOUBLE PRECISION NOT NULL,
    "issues" TEXT,
    "images" TEXT[],
    "reportedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskProgressReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TaskProgressReport_taskId_idx" ON "TaskProgressReport"("taskId");

-- CreateIndex
CREATE INDEX "TaskProgressReport_date_idx" ON "TaskProgressReport"("date");

-- AddForeignKey
ALTER TABLE "TaskProgressReport" ADD CONSTRAINT "TaskProgressReport_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
