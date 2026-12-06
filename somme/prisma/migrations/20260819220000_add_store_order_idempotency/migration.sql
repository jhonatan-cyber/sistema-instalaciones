ALTER TABLE "store_orders"
ADD COLUMN "idempotencyKey" TEXT;

CREATE UNIQUE INDEX "store_orders_idempotencyKey_key"
ON "store_orders"("idempotencyKey");
