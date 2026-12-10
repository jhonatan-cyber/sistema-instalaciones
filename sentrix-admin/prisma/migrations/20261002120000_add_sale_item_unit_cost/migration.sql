ALTER TABLE "sale_items" ADD COLUMN "unit_cost" DECIMAL(12,2);




UPDATE "sale_items" si
SET "unit_cost" = COALESCE(
  (
    SELECT pc."purchase_price"
    FROM "product_catalogs" pc
    WHERE pc."id" = si."productCatalogId"
  ),
  (
    SELECT p."purchasePrice"
    FROM "products" p
    WHERE p."id" = si."productId"
  )
)
WHERE si."unit_cost" IS NULL;
