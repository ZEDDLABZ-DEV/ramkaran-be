-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT');

-- CreateEnum
CREATE TYPE "ShiftType" AS ENUM ('DAY', 'EVENING', 'NIGHT', 'LATE_NIGHT');

-- CreateTable
CREATE TABLE "LabourAttendance" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "labourId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "AttendanceStatus" NOT NULL,
    "shifts" "ShiftType"[],
    "overtimeHours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "absentReason" TEXT,
    "markedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LabourAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LabourAdvance" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "labourId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "givenById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LabourAdvance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LabourAttendance_projectId_date_idx" ON "LabourAttendance"("projectId", "date");

-- CreateIndex
CREATE INDEX "LabourAttendance_labourId_idx" ON "LabourAttendance"("labourId");

-- CreateIndex
CREATE UNIQUE INDEX "LabourAttendance_projectId_labourId_date_key" ON "LabourAttendance"("projectId", "labourId", "date");

-- CreateIndex
CREATE INDEX "LabourAdvance_projectId_labourId_idx" ON "LabourAdvance"("projectId", "labourId");

-- AddForeignKey
ALTER TABLE "LabourAttendance" ADD CONSTRAINT "LabourAttendance_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabourAttendance" ADD CONSTRAINT "LabourAttendance_labourId_fkey" FOREIGN KEY ("labourId") REFERENCES "labours"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabourAttendance" ADD CONSTRAINT "LabourAttendance_markedById_fkey" FOREIGN KEY ("markedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabourAdvance" ADD CONSTRAINT "LabourAdvance_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabourAdvance" ADD CONSTRAINT "LabourAdvance_labourId_fkey" FOREIGN KEY ("labourId") REFERENCES "labours"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabourAdvance" ADD CONSTRAINT "LabourAdvance_givenById_fkey" FOREIGN KEY ("givenById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
