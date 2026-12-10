WITH item_totals AS (
    SELECT
        item."saleId",
        ROUND(SUM(
            CASE
                WHEN item."quantity" * item."price" > 0
                    THEN (item."quantity" * item."price")::numeric
                ELSE item."subtotal"::numeric
            END
        ), 2) AS subtotal
    FROM "sale_items" AS item
    GROUP BY item."saleId"
), payment_totals AS (
    SELECT
        sale."id",
        SUM(
            CASE
                WHEN jsonb_typeof(payment.value->'amount') = 'number'
                    THEN (payment.value->>'amount')::numeric
                ELSE 0
            END
        ) AS payment_total
    FROM "sales" AS sale
    CROSS JOIN LATERAL jsonb_array_elements(
        CASE
            WHEN jsonb_typeof(sale."payments") = 'array' THEN sale."payments"
            ELSE '[]'::jsonb
        END
    ) AS payment(value)
    GROUP BY sale."id"
), amount_sources AS (
    SELECT
        sale."id",
        sale."subtotal" AS stored_subtotal,
        sale."total" AS stored_total,
        sale."tax",
        sale."discount",
        COALESCE(item_totals.subtotal, 0) AS items_subtotal,
        COALESCE(payment_totals.payment_total, 0) AS payment_total
    FROM "sales" AS sale
    LEFT JOIN item_totals ON item_totals."saleId" = sale."id"
    LEFT JOIN payment_totals ON payment_totals."id" = sale."id"
), recovered_amounts AS (
    SELECT
        amount_sources."id",
        amount_sources.stored_subtotal,
        amount_sources.stored_total,
        CASE
            WHEN amount_sources.stored_subtotal > 0 THEN amount_sources.stored_subtotal::numeric
            WHEN amount_sources.items_subtotal > 0 THEN amount_sources.items_subtotal
            ELSE ROUND(amount_sources.payment_total + amount_sources."discount"::numeric - amount_sources."tax"::numeric, 2)
        END AS subtotal,
        CASE
            WHEN amount_sources.stored_total > 0 THEN amount_sources.stored_total::numeric
            WHEN amount_sources.stored_subtotal > 0
                THEN ROUND(amount_sources.stored_subtotal::numeric + amount_sources."tax"::numeric - amount_sources."discount"::numeric, 2)
            WHEN amount_sources.items_subtotal > 0
                THEN ROUND(amount_sources.items_subtotal + amount_sources."tax"::numeric - amount_sources."discount"::numeric, 2)
            ELSE amount_sources.payment_total
        END AS total
    FROM amount_sources
), repairable_sales AS (
    SELECT *
    FROM recovered_amounts
    WHERE (stored_subtotal = 0 OR stored_total = 0)
        AND subtotal > 0
        AND total > 0
), updated_items AS (
    UPDATE "sale_items" AS item
    SET "subtotal" = ROUND((item."quantity" * item."price")::numeric, 2)
    FROM repairable_sales
    WHERE item."saleId" = repairable_sales."id"
        AND item."quantity" * item."price" > 0
        AND item."subtotal" <> ROUND((item."quantity" * item."price")::numeric, 2)
    RETURNING item."saleId"
)
UPDATE "sales" AS sale
SET
    "subtotal" = CASE
        WHEN sale."subtotal" = 0 THEN repairable_sales.subtotal
        ELSE sale."subtotal"
    END,
    "total" = CASE
        WHEN sale."total" = 0 THEN repairable_sales.total
        ELSE sale."total"
    END
FROM repairable_sales
WHERE sale."id" = repairable_sales."id";