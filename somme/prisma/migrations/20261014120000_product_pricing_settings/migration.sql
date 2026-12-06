CREATE TABLE "product_pricing_settings" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "customer_price_multiplier" DECIMAL(8,4) NOT NULL DEFAULT 1.2,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "product_pricing_settings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "product_pricing_multiplier_positive" CHECK ("customer_price_multiplier" > 0)
);
