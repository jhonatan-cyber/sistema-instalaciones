CREATE TABLE "audit_events" (
  "id" TEXT NOT NULL, "entity_type" TEXT NOT NULL, "entity_id" TEXT NOT NULL,
  "action" TEXT NOT NULL, "user_id" TEXT, "before" JSONB, "after" JSONB,
  "metadata" JSONB, "correlation_id" TEXT, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "audit_events_entity_type_entity_id_created_at_idx" ON "audit_events"("entity_type", "entity_id", "created_at");
CREATE INDEX "audit_events_user_id_created_at_idx" ON "audit_events"("user_id", "created_at");
CREATE INDEX "audit_events_action_created_at_idx" ON "audit_events"("action", "created_at");

CREATE TABLE "operational_events" (
  "id" TEXT NOT NULL, "level" TEXT NOT NULL, "category" TEXT NOT NULL,
  "message" TEXT NOT NULL, "user_id" TEXT, "route" TEXT, "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "operational_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "operational_events_level_created_at_idx" ON "operational_events"("level", "created_at");
CREATE INDEX "operational_events_category_created_at_idx" ON "operational_events"("category", "created_at");
