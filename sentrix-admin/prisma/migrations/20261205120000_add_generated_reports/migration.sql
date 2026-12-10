CREATE TABLE "generated_reports" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "schedule_id" TEXT,
  "name" TEXT NOT NULL,
  "report_type" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "report_data" JSONB NOT NULL,
  "delivery_email" TEXT,
  "delivery_status" TEXT NOT NULL DEFAULT 'generated',
  "delivery_error" TEXT,
  "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "generated_reports_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "generated_reports_user_id_generated_at_idx" ON "generated_reports"("user_id", "generated_at");
CREATE INDEX "generated_reports_schedule_id_generated_at_idx" ON "generated_reports"("schedule_id", "generated_at");