-- CreateTable
CREATE TABLE "Unit" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Unit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Unit_name_key" ON "Unit"("name");

-- Seed common construction-material units
INSERT INTO "Unit" ("id", "name", "updatedAt") VALUES
  ('unit_bags',    'Bags',    CURRENT_TIMESTAMP),
  ('unit_tons',    'Tons',    CURRENT_TIMESTAMP),
  ('unit_kg',      'Kg',      CURRENT_TIMESTAMP),
  ('unit_pieces',  'Pieces',  CURRENT_TIMESTAMP),
  ('unit_liters',  'Liters',  CURRENT_TIMESTAMP),
  ('unit_meters',  'Meters',  CURRENT_TIMESTAMP),
  ('unit_sqft',    'Sq. Ft',  CURRENT_TIMESTAMP),
  ('unit_cuft',    'Cu. Ft',  CURRENT_TIMESTAMP),
  ('unit_rolls',   'Rolls',   CURRENT_TIMESTAMP),
  ('unit_boxes',   'Boxes',   CURRENT_TIMESTAMP);
