CREATE TABLE "mobile_sync_receipts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "operation_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL,
    "branch_id" TEXT,
    "payload_hash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'processing',
    "result" JSONB,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mobile_sync_receipts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "mobile_sync_receipts_user_id_operation_id_key"
ON "mobile_sync_receipts"("user_id", "operation_id");

CREATE INDEX "mobile_sync_receipts_user_id_created_at_idx"
ON "mobile_sync_receipts"("user_id", "created_at");

ALTER TABLE "mobile_sync_receipts"
ADD CONSTRAINT "mobile_sync_receipts_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;