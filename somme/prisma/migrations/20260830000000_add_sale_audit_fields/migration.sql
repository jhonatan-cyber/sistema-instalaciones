ALTER TABLE "sales" ADD COLUMN "cancelledAt" TIMESTAMP(3);
ALTER TABLE "sales" ADD COLUMN "cancelledByUserId" TEXT;
ALTER TABLE "sales" ADD COLUMN "cancelReason" TEXT;
ALTER TABLE "sales" ADD COLUMN "deletedAt" TIMESTAMP(3);
ALTER TABLE "sales" ADD COLUMN "deletedByUserId" TEXT;
