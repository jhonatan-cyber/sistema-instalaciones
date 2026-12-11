package products

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

func (backend *PostgresBackend) History(ctx context.Context, id string, limit int) ([]map[string]any, bool, error) {
	pool, err := backend.database(ctx)
	if err != nil {
		return nil, false, err
	}
	if limit < 1 {
		limit = 80
	}
	if limit > 500 {
		limit = 500
	}
	var (
		catalogID                         *string
		createdAt                         time.Time
		creatorFirstName, creatorLastName *string
	)
	err = pool.QueryRow(ctx, `SELECT p."catalog_product_id", p."createdAt", u."firstName", u."lastName" FROM "products" p LEFT JOIN "users" u ON u."id"=p."created_by_user_id" WHERE p."id"=$1`, id).Scan(&catalogID, &createdAt, &creatorFirstName, &creatorLastName)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, false, nil
	}
	if err != nil {
		return nil, false, err
	}
	productRows, err := pool.Query(ctx, `SELECT "id" FROM "products" WHERE ($2::text IS NOT NULL AND "catalog_product_id"=$2) OR ($2::text IS NULL AND "id"=$1)`, id, catalogID)
	if err != nil {
		return nil, false, err
	}
	productIDs := make([]string, 0)
	for productRows.Next() {
		var productID string
		if err := productRows.Scan(&productID); err != nil {
			productRows.Close()
			return nil, false, err
		}
		productIDs = append(productIDs, productID)
	}
	if err := productRows.Err(); err != nil {
		productRows.Close()
		return nil, false, err
	}
	productRows.Close()
	catalog := ""
	if catalogID != nil {
		catalog = *catalogID
	}
	rows, err := pool.Query(ctx, productHistorySQL, productIDs, catalog, id, limit)
	if err != nil {
		return nil, false, err
	}
	defer rows.Close()
	history := make([]map[string]any, 0)
	for rows.Next() {
		var (
			entryID, sourceType, direction, title      string
			occurredAt                                 time.Time
			quantity                                   int
			stockBefore, stockAfter                    *int
			detail, branchName, actorName, referenceID *string
			metadata                                   []byte
		)
		if err := rows.Scan(&entryID, &occurredAt, &sourceType, &direction, &quantity,
			&stockBefore, &stockAfter, &title, &detail, &branchName, &actorName, &referenceID, &metadata); err != nil {
			return nil, false, err
		}
		if sourceType == "activity_log" && title != "Producto registrado en el sistema" {
			quantity, direction, detail = activityChange(metadata, detail, quantity, direction)
		}
		entry := map[string]any{
			"id": entryID, "occurredAt": occurredAt.UTC().Format(time.RFC3339Nano),
			"sourceType": sourceType, "direction": direction, "quantity": quantity, "title": title,
			"branchName": branchName, "actorName": actorName,
		}
		if stockBefore != nil {
			entry["stockBefore"] = stockBefore
		}
		if stockAfter != nil {
			entry["stockAfter"] = stockAfter
		}
		if detail != nil && strings.TrimSpace(*detail) != "" {
			entry["detail"] = detail
		}
		if referenceID != nil && *referenceID != "" {
			entry["referenceId"] = referenceID
		}
		history = append(history, entry)
	}
	if err := rows.Err(); err != nil {
		return nil, false, err
	}
	hasCreationLog := false
	for _, entry := range history {
		if entry["sourceType"] == "activity_log" && entry["title"] == "Producto registrado en el sistema" {
			hasCreationLog = true
			break
		}
	}
	if !hasCreationLog {
		history = append(history, map[string]any{
			"id": "synthetic-create-" + id, "occurredAt": createdAt.UTC().Format(time.RFC3339Nano),
			"sourceType": "activity_log", "direction": "neutral", "quantity": 0,
			"title": "Producto registrado en el sistema", "detail": "Registro inicial del producto",
			"branchName": nil, "actorName": joinedName(creatorFirstName, creatorLastName), "referenceId": id,
		})
	}
	sort.SliceStable(history, func(left, right int) bool {
		leftTime, _ := time.Parse(time.RFC3339Nano, history[left]["occurredAt"].(string))
		rightTime, _ := time.Parse(time.RFC3339Nano, history[right]["occurredAt"].(string))
		return leftTime.After(rightTime)
	})
	if len(history) > limit {
		history = history[:limit]
	}
	return history, true, nil
}

func activityChange(metadata []byte, fallback *string, quantity int, direction string) (int, string, *string) {
	var values struct {
		Old map[string]any `json:"oldValues"`
		New map[string]any `json:"newValues"`
	}
	if json.Unmarshal(metadata, &values) != nil || values.Old == nil || values.New == nil {
		return quantity, direction, fallback
	}
	oldStock, oldExists := values.Old["stock"]
	newStock, newExists := values.New["stock"]
	if oldExists && newExists {
		oldValue, oldValid := number(oldStock)
		newValue, newValid := number(newStock)
		if oldValid && newValid && oldValue != newValue {
			quantity = int(math.Abs(newValue - oldValue))
			if newValue > oldValue {
				direction = "in"
			} else {
				direction = "out"
			}
		}
	}
	labels := map[string]string{
		"name": "Nombre", "code": "Código", "purchasePrice": "Precio Compra",
		"salePrice": "Precio Venta", "minimumStock": "Stock Mínimo",
	}
	fields := []string{"name", "code", "purchasePrice", "salePrice", "minimumStock"}
	changes := make([]string, 0)
	for _, field := range fields {
		oldValue, oldExists := values.Old[field]
		newValue, newExists := values.New[field]
		if oldExists && newExists && fmt.Sprint(oldValue) != fmt.Sprint(newValue) {
			changes = append(changes, fmt.Sprintf("%s (\"%v\" -> \"%v\")", labels[field], oldValue, newValue))
		}
	}
	if len(changes) == 0 {
		return quantity, direction, fallback
	}
	detail := strings.Join(changes, " | ")
	return quantity, direction, &detail
}

const productHistorySQL = `
WITH events AS (
	(SELECT 'entry-'||e."id" AS id, e."date" AS occurred_at, 'stock_entry'::text AS source_type,
		CASE WHEN e."quantity">=0 THEN 'in' ELSE 'out' END AS direction, ABS(e."quantity") AS quantity,
		e."stock_before" AS stock_before, e."stock_after" AS stock_after,
		CASE WHEN e."reason"='compra' THEN 'Entrada de stock por compra' ELSE 'Entrada de stock por '||e."reason" END AS title,
		COALESCE(e."notes",'') AS detail, b."name" AS branch_name,
		NULLIF(TRIM(COALESCE(u."firstName",'')||' '||COALESCE(u."lastName",'')),'') AS actor_name,
		e."id" AS reference_id, NULL::jsonb AS metadata
	 FROM "stock_entries" e LEFT JOIN "branches" b ON b."id"=e."branchId" LEFT JOIN "users" u ON u."id"=e."userId"
	 WHERE e."productId"=ANY($1::text[]) OR ($2<>'' AND e."productCatalogId"=$2)
	 ORDER BY e."date" DESC LIMIT $4)
	UNION ALL
	(SELECT 'withdrawal-'||w."id", w."date", 'withdrawal', 'out', w."quantity", NULL::int, NULL::int,
		'Salida por '||w."reason"||CASE WHEN w."status" IN ('cancelled','anulado','anulada') THEN ' (ANULADO)' ELSE '' END,
		'Entregado a: '||TRIM(COALESCE(u."firstName",'')||' '||COALESCE(u."lastName",''))||
		CASE WHEN du."id" IS NOT NULL THEN ' | Entregado por: '||TRIM(COALESCE(du."firstName",'')||' '||COALESCE(du."lastName",'')) ELSE '' END||
		CASE WHEN w."notes" IS NOT NULL THEN ' | Nota: '||w."notes" ELSE '' END,
		b."name", NULLIF(TRIM(COALESCE(u."firstName",'')||' '||COALESCE(u."lastName",'')),''), w."id", NULL::jsonb
	 FROM "withdrawals" w LEFT JOIN "branches" b ON b."id"=w."branchId"
	 LEFT JOIN "users" u ON u."id"=w."userId" LEFT JOIN "users" du ON du."id"=w."deliveredByUserId"
	 WHERE w."productId"=ANY($1::text[]) OR ($2<>'' AND w."productCatalogId"=$2)
	 ORDER BY w."date" DESC LIMIT $4)
	UNION ALL
	(SELECT 'transfer-'||ti."id", st."created_at", 'transfer', 'neutral', ti."quantity", NULL::int, NULL::int,
		'Transferencia entre sucursales'||CASE WHEN st."status" IN ('cancelled','anulado','anulada') THEN ' (ANULADA)' ELSE '' END,
		'De: '||COALESCE(fb."name",'Origen')||' -> Para: '||COALESCE(tb."name",'Destino')||CASE WHEN st."notes" IS NOT NULL THEN ' | Nota: '||st."notes" ELSE '' END,
		COALESCE(tb."name",fb."name"), NULLIF(TRIM(COALESCE(u."firstName",'')||' '||COALESCE(u."lastName",'')),''), st."id", NULL::jsonb
	 FROM "stock_transfer_items" ti JOIN "stock_transfers" st ON st."id"=ti."transfer_id"
	 LEFT JOIN "branches" fb ON fb."id"=st."from_branch_id" LEFT JOIN "branches" tb ON tb."id"=st."to_branch_id"
	 LEFT JOIN "users" u ON u."id"=st."user_id"
	 WHERE $2<>'' AND ti."product_catalog_id"=$2 ORDER BY st."created_at" DESC LIMIT $4)
	UNION ALL
	(SELECT 'purchase-'||pi."id", pu."date", 'purchase', 'in', pi."quantity", NULL::int, NULL::int,
		'Compra registrada'||CASE WHEN pu."status" IN ('cancelled','anulado','anulada') THEN ' (ANULADA)' ELSE '' END,
		'Proveedor: '||s."name"||' | Método: '||pu."paymentMethod", b."name",
		NULLIF(TRIM(COALESCE(u."firstName",'')||' '||COALESCE(u."lastName",'')),''), pu."id", NULL::jsonb
	 FROM "purchase_items" pi JOIN "purchases" pu ON pu."id"=pi."purchaseId"
	 JOIN "suppliers" s ON s."id"=pu."supplierId" LEFT JOIN "branches" b ON b."id"=pu."branchId"
	 LEFT JOIN "users" u ON u."id"=pu."buyerUserId"
	 WHERE (pi."productId"=ANY($1::text[]) OR ($2<>'' AND pi."productCatalogId"=$2))
	 AND NOT EXISTS (SELECT 1 FROM "stock_entries" se
		WHERE (se."productId"=pi."productId" OR ($2<>'' AND se."productCatalogId"=$2))
		AND (se."notes" LIKE '%[purchase:'||pu."id"||']%' OR
			(se."quantity"=pi."quantity" AND se."branchId" IS NOT DISTINCT FROM pu."branchId" AND
			 se."userId" IS NOT DISTINCT FROM pu."buyerUserId" AND ABS(EXTRACT(EPOCH FROM (se."date"-pu."date"))) <= 60)))
	 ORDER BY pu."date" DESC LIMIT $4)
	UNION ALL
	(SELECT 'sale-'||si."id", sa."date", 'sale', 'out', si."quantity", NULL::int, NULL::int,
		'Venta realizada'||CASE WHEN sa."status" IN ('cancelada','cancelled','anulado','anulada') THEN ' (ANULADA)' ELSE '' END,
		'Cliente: '||COALESCE(NULLIF(sa."clientName",''),'Cliente no registrado')||' | Pago: '||sa."paymentMethod"||' · Estado: '||sa."status,
		b."name", NULLIF(TRIM(COALESCE(u."firstName",'')||' '||COALESCE(u."lastName",'')),''), sa."id", NULL::jsonb
	 FROM "sale_items" si JOIN "sales" sa ON sa."id"=si."saleId" LEFT JOIN "branches" b ON b."id"=sa."branchId"
	 LEFT JOIN "users" u ON u."id"=sa."sellerUserId"
	 WHERE si."productId"=ANY($1::text[]) OR ($2<>'' AND si."productCatalogId"=$2)
	 ORDER BY sa."date" DESC LIMIT $4)
	UNION ALL
	(SELECT 'vehicle-'||vm."id", vm."createdAt", 'vehicle_movement',
		CASE WHEN vm."quantity">=0 THEN 'out' ELSE 'in' END,
		ABS(vm."quantity"), NULL::int, NULL::int,
		'Movimiento en vehiculo: '||CASE lower(COALESCE(vm."type",'')) WHEN 'supply' THEN 'Abastecimiento' WHEN 'assignment' THEN 'Asignacion' WHEN 'adjustment' THEN 'Ajuste' WHEN 'withdrawal' THEN 'Retiro' WHEN 'transfer' THEN 'Transferencia' ELSE COALESCE(vm."type",'Movimiento') END,
		'Vehículo: '||v."placa"||CASE WHEN vm."reason" IS NOT NULL THEN ' | Motivo: '||vm."reason" ELSE '' END,
		NULL::text, NULLIF(TRIM(COALESCE(u."firstName",'')||' '||COALESCE(u."lastName",'')),''), vm."id", NULL::jsonb
	 FROM "vehicle_movements" vm JOIN "vehiculos" v ON v."id"=vm."vehicleId" LEFT JOIN "users" u ON u."id"=vm."userId"
	 WHERE vm."productId"=ANY($1::text[]) AND lower(COALESCE(vm."type",'')) IN ('supply','assignment')
	 ORDER BY vm."createdAt" DESC LIMIT $4)
	UNION ALL
	(SELECT 'log-'||al."id", al."timestamp", 'activity_log',
		CASE WHEN COALESCE((al."metadata"#>>'{newValues,stock}')::numeric,0)>COALESCE((al."metadata"#>>'{oldValues,stock}')::numeric,0) THEN 'in'
		WHEN COALESCE((al."metadata"#>>'{newValues,stock}')::numeric,0)<COALESCE((al."metadata"#>>'{oldValues,stock}')::numeric,0) THEN 'out' ELSE 'neutral' END,
		ABS(COALESCE((al."metadata"#>>'{newValues,stock}')::numeric,0)-COALESCE((al."metadata"#>>'{oldValues,stock}')::numeric,0))::int,
		NULL::int, NULL::int, CASE WHEN al."action"='PRODUCT_CREATED' THEN 'Producto registrado en el sistema' ELSE 'Edición de producto' END,
		COALESCE(al."description",''), NULL::text, NULLIF(TRIM(COALESCE(u."firstName",'')||' '||COALESCE(u."lastName",'')),''), al."id", al."metadata"
	 FROM "activity_logs" al LEFT JOIN "users" u ON u."id"=al."userId"
	 WHERE al."action" IN ('PRODUCT_CREATED','PRODUCT_UPDATED') AND
		(al."metadata"->>'productId'=$3 OR ($2<>'' AND al."metadata"->>'catalogProductId'=$2))
	 ORDER BY al."timestamp" DESC LIMIT $4)
)
SELECT id, occurred_at, source_type, direction, quantity, stock_before, stock_after,
	 title, NULLIF(detail,''), branch_name, actor_name, reference_id, metadata
FROM events ORDER BY occurred_at DESC LIMIT $4
`
