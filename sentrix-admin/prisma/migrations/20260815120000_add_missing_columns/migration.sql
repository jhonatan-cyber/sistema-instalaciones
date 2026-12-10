-- AlterTable
ALTER TABLE "clients" ADD COLUMN IF NOT EXISTS "active" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "sn" TEXT;

-- AlterTable
ALTER TABLE "installations" ADD COLUMN IF NOT EXISTS "clientCi" TEXT;
ALTER TABLE "installations" ADD COLUMN IF NOT EXISTS "workToDo" TEXT;
ALTER TABLE "installations" ADD COLUMN IF NOT EXISTS "extraChargesApplicable" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "installations" ADD COLUMN IF NOT EXISTS "extraChargesNote" TEXT;
