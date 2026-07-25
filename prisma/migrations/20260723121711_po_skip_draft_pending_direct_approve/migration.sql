-- Remove DRAFT and PENDING from PurchaseOrderStatus and default new POs to APPROVED,
-- since only Admin creates POs and Admin also approves them (no separate review stage).
-- Any existing DRAFT/PENDING rows must already be migrated to APPROVED before this runs.
BEGIN;

CREATE TYPE "PurchaseOrderStatus_new" AS ENUM ('APPROVED', 'SENT', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED');

ALTER TABLE "PurchaseOrder" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "PurchaseOrder" ALTER COLUMN "status" TYPE "PurchaseOrderStatus_new" USING ("status"::text::"PurchaseOrderStatus_new");

ALTER TYPE "PurchaseOrderStatus" RENAME TO "PurchaseOrderStatus_old";
ALTER TYPE "PurchaseOrderStatus_new" RENAME TO "PurchaseOrderStatus";
DROP TYPE "PurchaseOrderStatus_old";

ALTER TABLE "PurchaseOrder" ALTER COLUMN "status" SET DEFAULT 'APPROVED';

COMMIT;
