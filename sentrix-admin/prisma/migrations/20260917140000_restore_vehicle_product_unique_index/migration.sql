

CREATE UNIQUE INDEX IF NOT EXISTS "vehicle_products_vehicleId_productId_key"
ON "vehicle_products"("vehicleId", "productId");
