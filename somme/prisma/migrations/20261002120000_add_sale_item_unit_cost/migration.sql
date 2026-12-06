ALTER TABLE "sale_items" ADD COLUMN "unit_cost" DECIMAL(12,2);

-- Backfill: congelar el costo vigente para las ventas ya realizadas.
-- Se resuelve primero el catalogo (fuente que usan los reportes) y si no
-- existe, el producto legacy.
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
