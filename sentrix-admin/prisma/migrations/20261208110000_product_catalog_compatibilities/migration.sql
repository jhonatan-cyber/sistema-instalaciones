CREATE TABLE "product_catalog_compatibilities" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "compatible_product_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_catalog_compatibilities_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "product_catalog_compatibilities_product_id_compatible_product_id_key"
ON "product_catalog_compatibilities"("product_id", "compatible_product_id");

CREATE INDEX "product_catalog_compatibilities_compatible_product_id_idx"
ON "product_catalog_compatibilities"("compatible_product_id");

ALTER TABLE "product_catalog_compatibilities"
ADD CONSTRAINT "product_catalog_compatibilities_product_id_fkey"
FOREIGN KEY ("product_id") REFERENCES "product_catalogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product_catalog_compatibilities"
ADD CONSTRAINT "product_catalog_compatibilities_compatible_product_id_fkey"
FOREIGN KEY ("compatible_product_id") REFERENCES "product_catalogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;