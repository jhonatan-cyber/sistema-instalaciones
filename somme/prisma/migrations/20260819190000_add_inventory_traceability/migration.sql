CREATE TABLE "inventory_lots" (
  "id" TEXT NOT NULL, "product_id" TEXT NOT NULL, "branch_id" TEXT NOT NULL,
  "code" TEXT NOT NULL, "quantity" INTEGER NOT NULL, "available_quantity" INTEGER NOT NULL,
  "expires_at" TIMESTAMP(3), "status" TEXT NOT NULL DEFAULT 'active',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "inventory_lots_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "inventory_lots_product_id_branch_id_code_key" ON "inventory_lots"("product_id", "branch_id", "code");
CREATE INDEX "inventory_lots_branch_id_status_expires_at_idx" ON "inventory_lots"("branch_id", "status", "expires_at");

CREATE TABLE "inventory_serials" (
  "id" TEXT NOT NULL, "product_id" TEXT NOT NULL, "branch_id" TEXT NOT NULL,
  "lot_id" TEXT, "serial" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'available',
  "order_id" TEXT, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "inventory_serials_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "inventory_serials_serial_key" ON "inventory_serials"("serial");
CREATE INDEX "inventory_serials_product_id_branch_id_status_idx" ON "inventory_serials"("product_id", "branch_id", "status");
CREATE INDEX "inventory_serials_lot_id_idx" ON "inventory_serials"("lot_id");

CREATE TABLE "stock_reservations" (
  "id" TEXT NOT NULL, "order_id" TEXT NOT NULL, "order_item_id" TEXT NOT NULL,
  "product_catalog_id" TEXT NOT NULL, "branch_id" TEXT, "quantity" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'active', "expires_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "stock_reservations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "stock_reservations_order_item_id_key" ON "stock_reservations"("order_item_id");
CREATE INDEX "stock_reservations_product_catalog_id_branch_id_status_expires_at_idx" ON "stock_reservations"("product_catalog_id", "branch_id", "status", "expires_at");
CREATE INDEX "stock_reservations_order_id_status_idx" ON "stock_reservations"("order_id", "status");
