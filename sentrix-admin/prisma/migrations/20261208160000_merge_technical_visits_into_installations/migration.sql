INSERT INTO "installations" (
    "id",
    "serviceType",
    "scheduledAt",
    "status",
    "assignedAt",
    "clientName",
    "clientAddress",
    "clientPhone",
    "detalles",
    "technicalDescription",
    "technicalDiagnosis",
    "workToDo",
    "notes",
    "createdAt",
    "updatedAt"
)
SELECT
    'legacy-technical-visit-' || report."id",
    'technical_visit',
    report."date",
    'pendiente',
    report."created_at",
    COALESCE(NULLIF(report."client_name", ''), 'Cliente no registrado'),
    NULLIF(report."location", ''),
    NULLIF(report."client_phone", ''),
    jsonb_build_object(
        'usedProducts', '[]'::jsonb,
        'warrantyPhotoUrl', report."photos"[1]
    )::text,
    NULLIF(CONCAT_WS(E'\n',
        NULLIF(report."site_type", ''),
        NULLIF(report."measurements", '')
    ), ''),
    NULLIF(CONCAT_WS(E'\n\n',
        NULLIF(report."requirements", ''),
        'Checklist de visita:' || E'\n' || jsonb_pretty(report."checklist")
    ), ''),
    NULLIF(report."materials", ''),
    NULLIF(CONCAT_WS(E'\n\n',
        NULLIF(report."notes", ''),
        'Informe anterior ID: ' || report."id",
        CASE WHEN cardinality(report."photos") > 0
            THEN 'Fotos de visita:' || E'\n' || array_to_string(report."photos", E'\n')
        END,
        'Técnico de origen: ' || report."created_by"
    ), ''),
    report."created_at",
    report."updated_at"
FROM "technical_visit_reports" AS report
ON CONFLICT ("id") DO NOTHING;

DROP TABLE "technical_visit_reports";