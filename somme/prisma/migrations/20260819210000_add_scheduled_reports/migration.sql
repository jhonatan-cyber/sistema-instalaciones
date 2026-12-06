CREATE TABLE "scheduled_reports" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "report_type" TEXT NOT NULL,
  "frequency" TEXT NOT NULL,
  "delivery_email" TEXT,
  "filters" JSONB,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "next_run_at" TIMESTAMP(3) NOT NULL,
  "last_run_at" TIMESTAMP(3),
  "last_status" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "scheduled_reports_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "scheduled_reports_user_id_enabled_idx" ON "scheduled_reports"("user_id", "enabled");
CREATE INDEX "scheduled_reports_enabled_next_run_at_idx" ON "scheduled_reports"("enabled", "next_run_at");
