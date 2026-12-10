-- Convert restored pre-ledger CashRecord aggregates into idempotent baseline
-- movements. Records that already contain any ledger movement are untouched.
INSERT INTO "cash_movements" (
  "id",
  "idempotency_key",
  "type",
  "direction",
  "amount",
  "payment_method",
  "cashRecordId",
  "branchId",
  "userId",
  "reference_type",
  "reference_id",
  "status",
  "metadata",
  "createdAt"
)
SELECT
  'legacy-' || md5(source."cashRecordId" || ':' || source.bucket),
  'legacy-cash-record:' || source."cashRecordId" || ':' || source.bucket,
  CASE WHEN source.direction = 'OUT' THEN 'legacy_expense' ELSE 'legacy_income' END,
  source.direction,
  source.amount,
  source.payment_method,
  source."cashRecordId",
  source."branchId",
  source."userId",
  'cash_record_legacy',
  source."cashRecordId",
  'posted',
  jsonb_build_object('backfill', true, 'source', 'cash_record_legacy', 'bucket', source.bucket),
  source."createdAt"
FROM (
  SELECT cr.id AS "cashRecordId", cr."branchId", cr."userId", cr.date AS "createdAt",
         'cash' AS bucket, 'IN' AS direction, 'efectivo' AS payment_method, cr."cashIncome" AS amount
  FROM cash_records cr
  UNION ALL
  SELECT cr.id, cr."branchId", cr."userId", cr.date,
         'qr', 'IN', 'qr', cr."qrIncome"
  FROM cash_records cr
  UNION ALL
  SELECT cr.id, cr."branchId", cr."userId", cr.date,
         'card', 'IN', 'tarjeta', cr."cardIncome"
  FROM cash_records cr
  UNION ALL
  SELECT cr.id, cr."branchId", cr."userId", cr.date,
         'transfer', 'IN', 'transferencia', cr."transferIncome"
  FROM cash_records cr
  UNION ALL
  SELECT cr.id, cr."branchId", cr."userId", cr.date,
         'expenses', 'OUT', 'efectivo', cr."cashExpenses"
  FROM cash_records cr
) AS source
WHERE source.amount > 0
  AND NOT EXISTS (
    SELECT 1
    FROM cash_movements existing
    WHERE existing."cashRecordId" = source."cashRecordId"
  )
ON CONFLICT ("idempotency_key") DO NOTHING;
