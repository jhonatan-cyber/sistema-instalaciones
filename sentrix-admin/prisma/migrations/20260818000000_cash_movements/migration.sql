CREATE TABLE "cash_movements" (
    "id" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "payment_method" TEXT NOT NULL,
    "cashRecordId" TEXT NOT NULL,
    "branchId" TEXT,
    "userId" TEXT,
    "reference_type" TEXT NOT NULL,
    "reference_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'posted',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "cash_movements_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "cash_movements_idempotency_key_key" ON "cash_movements"("idempotency_key");
CREATE INDEX "cash_movements_cash_record_id_createdAt_idx" ON "cash_movements"("cashRecordId", "createdAt");
CREATE INDEX "cash_movements_branch_id_createdAt_idx" ON "cash_movements"("branchId", "createdAt");
CREATE INDEX "cash_movements_reference_type_reference_id_idx" ON "cash_movements"("reference_type", "reference_id");

ALTER TABLE "cash_movements" ADD CONSTRAINT "cash_movements_cash_record_id_fkey"
  FOREIGN KEY ("cashRecordId") REFERENCES "cash_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "cash_movements" ADD CONSTRAINT "cash_movements_user_id_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
