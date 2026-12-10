


ALTER TABLE "withdrawals" ADD COLUMN "product_name" TEXT;
ALTER TABLE "stock_entries" ADD COLUMN "product_name" TEXT;





UPDATE "withdrawals" w
SET "product_name" = COALESCE(
  (
    SELECT pc."name"
    FROM "product_catalogs" pc
    WHERE pc."id" = w."productCatalogId"
  ),
  (
    SELECT p."name"
    FROM "products" p
    WHERE p."id" = w."productId"
  )
)
WHERE w."product_name" IS NULL;

UPDATE "stock_entries" se
SET "product_name" = COALESCE(
  (
    SELECT pc."name"
    FROM "product_catalogs" pc
    WHERE pc."id" = se."productCatalogId"
  ),
  (
    SELECT p."name"
    FROM "products" p
    WHERE p."id" = se."productId"
  )
)
WHERE se."product_name" IS NULL;