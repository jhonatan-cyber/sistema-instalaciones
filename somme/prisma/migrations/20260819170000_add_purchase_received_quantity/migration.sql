ALTER TABLE "purchase_items"
ADD COLUMN "receivedQuantity" INTEGER NOT NULL DEFAULT 0;

UPDATE "purchase_items" AS item
SET "receivedQuantity" = item."quantity"
FROM "purchases" AS purchase
WHERE item."purchaseId" = purchase."id"
  AND purchase."status" IN ('recibida', 'parcial', 'pagada', 'finalizado');

UPDATE "purchases" SET "status" = 'recibida' WHERE "status" = 'parcial';
