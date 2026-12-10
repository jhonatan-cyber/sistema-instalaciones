CREATE TABLE "technical_visit_reports" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "client_name" TEXT NOT NULL,
    "client_phone" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "site_type" TEXT NOT NULL,
    "measurements" TEXT NOT NULL,
    "requirements" TEXT NOT NULL,
    "materials" TEXT NOT NULL,
    "notes" TEXT NOT NULL,
    "photos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "checklist" JSONB NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "technical_visit_reports_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "technical_visit_reports_id_created_by_key"
ON "technical_visit_reports"("id", "created_by");

CREATE INDEX "technical_visit_reports_date_idx"
ON "technical_visit_reports"("date");

CREATE INDEX "technical_visit_reports_created_by_date_idx"
ON "technical_visit_reports"("created_by", "date");

ALTER TABLE "technical_visit_reports"
ADD CONSTRAINT "technical_visit_reports_created_by_fkey"
FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;