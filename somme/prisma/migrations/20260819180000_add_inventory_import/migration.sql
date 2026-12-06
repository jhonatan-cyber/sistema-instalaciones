CREATE TABLE "inventory_imports" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "row_count" INTEGER NOT NULL,
  "summary" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "inventory_imports_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "inventory_imports_created_at_idx" ON "inventory_imports"("created_at");
