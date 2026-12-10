


ALTER TABLE "vehicle_movements" ADD COLUMN "product_name" TEXT;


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