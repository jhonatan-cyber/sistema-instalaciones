ALTER TABLE "purchase_items" ADD COLUMN "product_name" TEXT;

-- Backfill: congelar el nombre vigente para las compras ya realizadas.
-- Mismo criterio que en sale_items: primero el catalogo, luego el producto legacy.
UPDATE "purchase_items" pi
SET "product_name" = COALESCE(
  (
    SELECT pc."name"
    FROM "product_catalogs" pc
    WHERE pc."id" = pi."productCatalogId"
  ),
  (
    SELECT p."name"
    FROM "products" p
    WHERE p."id" = pi."productId"
  )
)
WHERE pi."product_name" IS NULL;