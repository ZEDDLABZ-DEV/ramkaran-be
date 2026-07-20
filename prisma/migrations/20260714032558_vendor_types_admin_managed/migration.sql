-- Convert Vendor.vendorType from enum to text in place (no data loss)
ALTER TABLE "Vendor" ALTER COLUMN "vendorType" DROP DEFAULT;
ALTER TABLE "Vendor" ALTER COLUMN "vendorType" TYPE TEXT USING "vendorType"::text;
ALTER TABLE "Vendor" ALTER COLUMN "vendorType" SET DEFAULT 'MATERIAL_SUPPLIER';

-- DropEnum
DROP TYPE "VendorType";

-- CreateTable
CREATE TABLE "VendorType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VendorType_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VendorType_name_key" ON "VendorType"("name");

-- Seed the vendor types that previously existed as enum values
INSERT INTO "VendorType" ("id", "name", "description", "updatedAt") VALUES
  ('vtype_material_supplier', 'MATERIAL_SUPPLIER', 'Material Supplier', CURRENT_TIMESTAMP),
  ('vtype_labor_contractor',  'LABOR_CONTRACTOR',  'Labor Contractor',  CURRENT_TIMESTAMP),
  ('vtype_service_provider',  'SERVICE_PROVIDER',  'Service Provider',  CURRENT_TIMESTAMP),
  ('vtype_equipment_rental',  'EQUIPMENT_RENTAL',  'Equipment Rental',  CURRENT_TIMESTAMP),
  ('vtype_transporter',       'TRANSPORTER',       'Transporter',       CURRENT_TIMESTAMP);
