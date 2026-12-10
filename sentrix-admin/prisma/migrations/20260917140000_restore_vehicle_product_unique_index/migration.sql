-- Restore the uniqueness required by vehicle stock upserts in databases
-- where this index is missing, even though the initial migration defines it.
CREATE UNIQUE INDEX IF NOT EXISTS "vehicle_products_vehicleId_productId_key"
ON "vehicle_products"("vehicleId", "productId");
