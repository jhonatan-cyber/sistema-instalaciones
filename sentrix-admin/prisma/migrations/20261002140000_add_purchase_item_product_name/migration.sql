ALTER TABLE "purchase_items" ADD COLUMN "product_name" TEXT;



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