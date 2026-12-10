ALTER TABLE "sale_items" ADD COLUMN "product_name" TEXT;

-- Backfill: congelar el nombre vigente para las ventas ya realizadas.
UPDATE "sale_items" si
SET "product_name" = COALESCE(
  (
    SELECT pc."name"
    FROM "product_catalogs" pc
    WHERE pc."id" = si."productCatalogId"
  ),
  (
    SELECT p."name"
    FROM "products" p
    WHERE p."id" = si."productId"
  )
)
WHERE si."product_name" IS NULL;