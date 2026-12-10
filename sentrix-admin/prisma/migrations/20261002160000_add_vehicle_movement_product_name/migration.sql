-- El historial de movimientos de vehiculo queda congelado: renombrar el
-- producto no debe reescribir los abastecimientos y retiros ya registrados.

ALTER TABLE "vehicle_movements" ADD COLUMN "product_name" TEXT;

-- Backfill: mismo criterio que en el resto de tablas (catalogo, luego producto).
UPDATE "vehicle_movements" vm
SET "product_name" = COALESCE(
  (
    SELECT pc."name"
    FROM "product_catalogs" pc
    WHERE pc."id" = (
      SELECT p."catalog_product_id"
      FROM "products" p
      WHERE p."id" = vm."productId"
    )
  ),
  (
    SELECT p."name"
    FROM "products" p
    WHERE p."id" = vm."productId"
  )
)
WHERE vm."product_name" IS NULL;