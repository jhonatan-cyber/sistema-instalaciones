package products

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type productInput struct {
	Code, Name, CategoryID, Unit                    string
	SN, ParentID, SupplierID, BrandID, Brand, Model string
	Description, Photo                              string
	Photos                                          []string
	PurchasePrice, SalePrice                        float64
	Stock, MinimumStock                             int
	Active                                          bool
	NextArrivalDate                                 *time.Time
}

func (backend *PostgresBackend) Create(ctx context.Context, userID string, input map[string]any) (map[string]any, error) {
	parsed, err := parseProductInput(input, true)
	if err != nil {
		return nil, err
	}
	if parsed.Code == "" {
		parsed.Code = fmt.Sprintf("PROD-%06d", time.Now().UnixMilli()%1_000_000)
	}
	images := normalizePhotos(parsed.Photo, parsed.Photos)
	parsed.Photo, parsed.Photos = images.primary, images.all
	pool, err := backend.database(ctx)
	if err != nil {
		return nil, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	var existingID, categoryName string
	err = tx.QueryRow(ctx, `
		SELECT pc."id", c."name"
		FROM "product_catalogs" pc
		LEFT JOIN "categories" c ON c."id" = pc."category_id"
		WHERE pc."code" = $1 LIMIT 1
	`, parsed.Code).Scan(&existingID, &categoryName)
	if err == nil {
		return nil, &APIError{Status: 400, Message: fmt.Sprintf("Ya existe un producto con el codigo %q en el catalogo (categoría: %s)", parsed.Code, categoryName)}
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return nil, err
	}
	catalogID, err := newUUID()
	if err != nil {
		return nil, err
	}
	_, err = tx.Exec(ctx, `
		INSERT INTO "product_catalogs" (
			"id", "code", "name", "category_id", "purchase_price", "sale_price", "minimum_stock",
			"unit", "supplier_id", "brand_id", "brand", "model", "next_arrival_date", "description",
			"photo", "photos", "active", "created_at", "updated_at"
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,TRUE,NOW(),NOW())
	`, catalogID, parsed.Code, parsed.Name, parsed.CategoryID, parsed.PurchasePrice, parsed.SalePrice,
		parsed.MinimumStock, parsed.Unit, nullable(parsed.SupplierID), nullable(parsed.BrandID), nullable(parsed.Brand),
		nullable(parsed.Model), parsed.NextArrivalDate, nullable(parsed.Description), nullable(parsed.Photo), parsed.Photos)
	if err != nil {
		return nil, err
	}
	branchRows, err := tx.Query(ctx, `SELECT "id" FROM "branches" WHERE "active" = TRUE ORDER BY "name" ASC`)
	if err != nil {
		return nil, err
	}
	branchIDs := make([]string, 0)
	for branchRows.Next() {
		var branchID string
		if err := branchRows.Scan(&branchID); err != nil {
			branchRows.Close()
			return nil, err
		}
		branchIDs = append(branchIDs, branchID)
	}
	if err := branchRows.Err(); err != nil {
		branchRows.Close()
		return nil, err
	}
	branchRows.Close()
	productIDs := make([]string, 0, len(branchIDs))
	for index, branchID := range branchIDs {
		productID, err := newUUID()
		if err != nil {
			return nil, err
		}
		if index == 0 {
			_, err = tx.Exec(ctx, productInsertSQL, productID, parsed.Code, parsed.Name, parsed.SN,
				parsed.CategoryID, parsed.PurchasePrice, parsed.SalePrice, parsed.MinimumStock,
				parsed.Unit, nullable(parsed.SupplierID), branchID, nullable(parsed.BrandID), nullable(parsed.Brand),
				nullable(parsed.Model), nullable(parsed.ParentID), parsed.NextArrivalDate, nullable(parsed.Description),
				nullable(parsed.Photo), parsed.Photos, catalogID, userID)
		} else {
			_, err = tx.Exec(ctx, productInsertSQL, productID, parsed.Code, parsed.Name, parsed.SN,
				parsed.CategoryID, parsed.PurchasePrice, parsed.SalePrice, parsed.MinimumStock,
				parsed.Unit, nullable(parsed.SupplierID), branchID, nullable(parsed.BrandID), nullable(parsed.Brand),
				nullable(parsed.Model), nullable(parsed.ParentID), parsed.NextArrivalDate, nullable(parsed.Description),
				nullable(parsed.Photo), parsed.Photos, catalogID, userID)
		}
		if err != nil {
			return nil, err
		}
		productIDs = append(productIDs, productID)
		inventoryID, err := newUUID()
		if err != nil {
			return nil, err
		}
		_, err = tx.Exec(ctx, `INSERT INTO "product_branch_inventories" ("id", "product_catalog_id", "branch_id", "stock", "status", "created_at", "updated_at") VALUES ($1,$2,$3,0,'active',NOW(),NOW())`, inventoryID, catalogID, branchID)
		if err != nil {
			return nil, err
		}
	}
	if len(branchIDs) == 0 {
		productID, err := newUUID()
		if err != nil {
			return nil, err
		}
		_, err = tx.Exec(ctx, productInsertSQL, productID, parsed.Code, parsed.Name, parsed.SN,
			parsed.CategoryID, parsed.PurchasePrice, parsed.SalePrice, parsed.MinimumStock,
			parsed.Unit, nullable(parsed.SupplierID), nil, nullable(parsed.BrandID), nullable(parsed.Brand),
			nullable(parsed.Model), nullable(parsed.ParentID), parsed.NextArrivalDate, nullable(parsed.Description),
			nullable(parsed.Photo), parsed.Photos, catalogID, userID)
		if err != nil {
			return nil, err
		}
		productIDs = append(productIDs, productID)
		inventoryID, err := newUUID()
		if err != nil {
			return nil, err
		}
		_, err = tx.Exec(ctx, `INSERT INTO "product_branch_inventories" ("id", "product_catalog_id", "branch_id", "stock", "status", "created_at", "updated_at") VALUES ($1,$2,NULL,0,'active',NOW(),NOW())`, inventoryID, catalogID)
		if err != nil {
			return nil, err
		}
	}
	if userID != "" {
		metadata, _ := json.Marshal(map[string]any{
			"productId": productIDs[0], "catalogProductId": catalogID, "name": parsed.Name,
			"code": parsed.Code, "stock": 0, "purchasePrice": parsed.PurchasePrice, "salePrice": parsed.SalePrice,
		})
		_, err = tx.Exec(ctx, `INSERT INTO "activity_logs" ("id", "userId", "action", "description", "metadata", "timestamp") VALUES ($1,$2,'PRODUCT_CREATED',$3,$4::jsonb,NOW())`, mustUUID(), userID, "Producto registrado: "+parsed.Name, metadata)
		if err != nil {
			return nil, err
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	product, _, err := backend.Get(ctx, productIDs[0], "")
	if err != nil {
		return nil, err
	}
	publishProductEvents("create", productIDs[0], catalogID, "Nuevo producto creado: "+parsed.Name)
	return selectedBranchProduct(product, productIDs[0]), nil
}

func (backend *PostgresBackend) Update(ctx context.Context, id, userID string, input map[string]any) (map[string]any, error) {
	if err := validateUpdateInput(input); err != nil {
		return nil, err
	}
	pool, err := backend.database(ctx)
	if err != nil {
		return nil, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	currentRows, err := fetchProducts(ctx, tx, Filters{ProductID: id}, true)
	if err != nil {
		return nil, err
	}
	if len(currentRows) == 0 {
		return nil, &APIError{Status: 404, Message: "Product not found"}
	}
	current := currentRows[0]
	merged, err := mergeProductInput(current, input)
	if err != nil {
		return nil, err
	}
	images := normalizePhotos(merged.Photo, merged.Photos)
	merged.Photo, merged.Photos = images.primary, images.all
	if _, hasCode := input["code"]; hasCode && current.CatalogProductID != nil {
		var duplicate bool
		err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM "product_catalogs" WHERE "code" = $1 AND "id" <> $2)`, merged.Code, *current.CatalogProductID).Scan(&duplicate)
		if err != nil {
			return nil, err
		}
		if duplicate {
			return nil, &APIError{Status: 400, Message: fmt.Sprintf("Ya existe otro producto con el código %q en el catálogo", merged.Code)}
		}
	}
	catalogID := valueOrEmpty(current.CatalogProductID)
	if catalogID == "" {
		catalogID, err = newUUID()
		if err != nil {
			return nil, err
		}
		_, err = tx.Exec(ctx, catalogInsertOrUpdateSQL, catalogID, merged.Code, merged.Name, merged.CategoryID,
			merged.PurchasePrice, merged.SalePrice, merged.MinimumStock, merged.Unit, nullable(merged.SupplierID),
			nullable(merged.BrandID), nullable(merged.Brand), nullable(merged.Model), merged.NextArrivalDate,
			nullable(merged.Description), nullable(merged.Photo), merged.Photos, merged.Active)
	} else {
		_, err = tx.Exec(ctx, `UPDATE "product_catalogs" SET "code"=$2,"name"=$3,"category_id"=$4,"purchase_price"=$5,"sale_price"=$6,"minimum_stock"=$7,"unit"=$8,"supplier_id"=$9,"brand_id"=$10,"brand"=$11,"model"=$12,"next_arrival_date"=$13,"description"=$14,"photo"=$15,"photos"=$16,"active"=$17,"updated_at"=NOW() WHERE "id"=$1`,
			catalogID, merged.Code, merged.Name, merged.CategoryID, merged.PurchasePrice, merged.SalePrice,
			merged.MinimumStock, merged.Unit, nullable(merged.SupplierID), nullable(merged.BrandID), nullable(merged.Brand),
			nullable(merged.Model), merged.NextArrivalDate, nullable(merged.Description), nullable(merged.Photo), merged.Photos, merged.Active)
	}
	if err != nil {
		return nil, err
	}
	if active, ok := input["active"].(bool); ok {
		branchID := stringValue(input["branchId"])
		if branchID != "" {
			_, err = tx.Exec(ctx, `UPDATE "products" SET "active"=$3 WHERE "catalog_product_id"=$1 AND "branchId"=$2`, catalogID, branchID, active)
		} else {
			_, err = tx.Exec(ctx, `UPDATE "products" SET "active"=$2 WHERE "catalog_product_id"=$1`, catalogID, active)
		}
		if err != nil {
			return nil, err
		}
	}
	_, err = tx.Exec(ctx, `UPDATE "products" SET "code"=$2,"name"=$3,"categoryId"=$4,"parent_id"=$5,"purchasePrice"=$6,"salePrice"=$7,"minimumStock"=$8,"unit"=$9,"supplierId"=$10,"brand_id"=$11,"brand"=$12,"model"=$13,"sn"=$14,"next_arrival_date"=$15,"description"=$16,"photo"=$17,"photos"=$18,"catalog_product_id"=$19 WHERE "catalog_product_id"=$1 OR "id"=$20`,
		catalogID, merged.Code, merged.Name, merged.CategoryID, nullable(merged.ParentID), merged.PurchasePrice,
		merged.SalePrice, merged.MinimumStock, merged.Unit, nullable(merged.SupplierID), nullable(merged.BrandID),
		nullable(merged.Brand), nullable(merged.Model), nullable(merged.SN), merged.NextArrivalDate,
		nullable(merged.Description), nullable(merged.Photo), merged.Photos, catalogID, id)
	if err != nil {
		return nil, err
	}
	if stock, ok := input["stock"]; ok {
		numeric, _ := number(stock)
		_, err = tx.Exec(ctx, `UPDATE "products" SET "stock"=$2 WHERE "id"=$1`, id, int(numeric))
		if err != nil {
			return nil, err
		}
	}
	if err := syncCatalogInventories(ctx, tx, catalogID); err != nil {
		return nil, err
	}
	if userID != "" {
		metadata, _ := json.Marshal(map[string]any{
			"productId": id, "catalogProductId": catalogID,
			"oldValues": map[string]any{"name": current.Name, "code": current.Code, "purchasePrice": current.PurchasePrice, "salePrice": current.SalePrice, "stock": current.Stock, "minimumStock": current.MinimumStock},
			"newValues": map[string]any{"name": merged.Name, "code": merged.Code, "purchasePrice": merged.PurchasePrice, "salePrice": merged.SalePrice, "stock": valueOrNumber(input["stock"], current.Stock), "minimumStock": merged.MinimumStock},
		})
		_, err = tx.Exec(ctx, `INSERT INTO "activity_logs" ("id", "userId", "action", "description", "metadata", "timestamp") VALUES ($1,$2,'PRODUCT_UPDATED','Producto editado',$3::jsonb,NOW())`, mustUUID(), userID, metadata)
		if err != nil {
			return nil, err
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	product, _, err := backend.Get(ctx, id, "")
	if err != nil {
		return nil, err
	}
	publishProductEvents("update", id, catalogID, "Producto actualizado: "+merged.Name)
	return selectedBranchProduct(product, id), nil
}

func (backend *PostgresBackend) Delete(ctx context.Context, id string) (map[string]any, error) {
	pool, err := backend.database(ctx)
	if err != nil {
		return nil, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	var catalogID *string
	err = tx.QueryRow(ctx, `SELECT "catalog_product_id" FROM "products" WHERE "id"=$1 FOR UPDATE`, id).Scan(&catalogID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, &APIError{Status: 404, Message: "Product not found"}
	}
	if err != nil {
		return nil, err
	}
	productIDs := []string{id}
	if catalogID != nil {
		rows, err := tx.Query(ctx, `SELECT "id" FROM "products" WHERE "catalog_product_id"=$1`, *catalogID)
		if err != nil {
			return nil, err
		}
		productIDs = productIDs[:0]
		for rows.Next() {
			var productID string
			if err := rows.Scan(&productID); err != nil {
				rows.Close()
				return nil, err
			}
			productIDs = append(productIDs, productID)
		}
		if err := rows.Err(); err != nil {
			rows.Close()
			return nil, err
		}
		rows.Close()
	}
	for _, table := range []string{"sale_items", "purchase_items", "quotation_items", "stock_entries", "withdrawals"} {
		if _, err := tx.Exec(ctx, `DELETE FROM "`+table+`" WHERE "productId" = ANY($1)`, productIDs); err != nil {
			return nil, err
		}
	}
	if catalogID != nil {
		if _, err := tx.Exec(ctx, `DELETE FROM "stock_transfer_items" WHERE "product_catalog_id"=$1`, *catalogID); err != nil {
			return nil, err
		}
	}
	if _, err := tx.Exec(ctx, `DELETE FROM "products" WHERE "id" = ANY($1)`, productIDs); err != nil {
		return nil, err
	}
	deletedCatalog := catalogID != nil
	if deletedCatalog {
		if _, err := tx.Exec(ctx, `DELETE FROM "product_catalogs" WHERE "id"=$1`, *catalogID); err != nil {
			return nil, err
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	publishProductEvents("delete", id, valueOrEmpty(catalogID), "")
	return map[string]any{"message": "Product deleted successfully", "deletedProducts": len(productIDs), "deletedCatalog": deletedCatalog}, nil
}

const productInsertSQL = `INSERT INTO "products" ("id","code","name","sn","categoryId","purchasePrice","salePrice","stock","minimumStock","unit","supplierId","branchId","brand_id","brand","model","parent_id","next_arrival_date","description","photo","photos","catalog_product_id","created_by_user_id","active","createdAt") VALUES ($1,$2,$3,$4,$5,$6,$7,0,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,TRUE,NOW())`

const catalogInsertOrUpdateSQL = `INSERT INTO "product_catalogs" ("id","code","name","category_id","purchase_price","sale_price","minimum_stock","unit","supplier_id","brand_id","brand","model","next_arrival_date","description","photo","photos","active","created_at","updated_at") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,NOW(),NOW()) ON CONFLICT ("id") DO UPDATE SET "code"=EXCLUDED."code","name"=EXCLUDED."name","category_id"=EXCLUDED."category_id","purchase_price"=EXCLUDED."purchase_price","sale_price"=EXCLUDED."sale_price","minimum_stock"=EXCLUDED."minimum_stock","unit"=EXCLUDED."unit","supplier_id"=EXCLUDED."supplier_id","brand_id"=EXCLUDED."brand_id","brand"=EXCLUDED."brand","model"=EXCLUDED."model","next_arrival_date"=EXCLUDED."next_arrival_date","description"=EXCLUDED."description","photo"=EXCLUDED."photo","photos"=EXCLUDED."photos","active"=EXCLUDED."active","updated_at"=NOW()`

type normalizedImages struct {
	primary string
	all     []string
}

func normalizePhotos(photo string, photos []string) normalizedImages {
	clean := make([]string, 0, len(photos)+1)
	seen := make(map[string]struct{})
	for _, value := range photos {
		value = strings.TrimSpace(value)
		if value == "" {
			continue
		}
		if _, ok := seen[value]; !ok {
			clean = append(clean, value)
			seen[value] = struct{}{}
		}
	}
	primary := strings.TrimSpace(photo)
	if primary == "" && len(clean) > 0 {
		primary = clean[0]
	}
	if primary != "" {
		if _, ok := seen[primary]; !ok {
			clean = append([]string{primary}, clean...)
		}
	}
	return normalizedImages{primary: primary, all: clean}
}

func parseProductInput(input map[string]any, creating bool) (productInput, error) {
	result := productInput{
		Code: stringValue(input["code"]), Name: strings.TrimSpace(stringValue(input["name"])),
		CategoryID: stringValue(input["categoryId"]), Unit: stringValue(input["unit"]),
		SN: stringValue(input["sn"]), ParentID: stringValue(input["parentId"]),
		SupplierID: stringValue(input["supplierId"]), BrandID: stringValue(input["brandId"]),
		Brand: stringValue(input["brand"]), Model: stringValue(input["model"]),
		Description: stringValue(input["description"]), Photo: stringValue(input["photo"]),
		Active: true,
	}
	if rawPhotos, ok := input["photos"].([]any); ok {
		for _, photo := range rawPhotos {
			if value, ok := photo.(string); ok && strings.TrimSpace(value) != "" {
				result.Photos = append(result.Photos, value)
			}
		}
	}
	if value, ok := input["active"].(bool); ok {
		result.Active = value
	}
	if value, ok := input["purchasePrice"]; ok {
		result.PurchasePrice, _ = number(value)
	}
	if value, ok := input["salePrice"]; ok {
		result.SalePrice, _ = number(value)
	}
	if value, ok := input["stock"]; ok {
		parsed, valid := number(value)
		if !valid || parsed != math.Trunc(parsed) {
			return productInput{}, &APIError{Status: 400, Message: "El stock debe ser un número entero"}
		}
		result.Stock = int(parsed)
	}
	if value, ok := input["minimumStock"]; ok {
		parsed, valid := number(value)
		if !valid || parsed != math.Trunc(parsed) {
			return productInput{}, &APIError{Status: 400, Message: "El stock mínimo debe ser un número entero"}
		}
		result.MinimumStock = int(parsed)
	}
	if result.Unit == "" {
		result.Unit = "unidad"
	}
	if value, ok := input["nextArrivalDate"]; ok && value != nil && value != "" {
		date, err := parseDate(value)
		if err != nil {
			return productInput{}, &APIError{Status: 400, Message: "Fecha de llegada inválida"}
		}
		result.NextArrivalDate = &date
	}
	if creating {
		if len(result.Name) < 3 {
			return productInput{}, &APIError{Status: 400, Message: "El nombre debe tener al menos 3 caracteres"}
		}
		if result.CategoryID == "" {
			return productInput{}, &APIError{Status: 400, Message: "Debe seleccionar una categoría"}
		}
		if _, ok := input["salePrice"]; !ok || result.SalePrice <= 0 {
			return productInput{}, &APIError{Status: 400, Message: "El precio de venta debe ser positivo"}
		}
	}
	if result.PurchasePrice < 0 || result.SalePrice > 9999999999.99 || result.PurchasePrice > 9999999999.99 {
		return productInput{}, &APIError{Status: 400, Message: "El precio de producto es inválido"}
	}
	if result.Stock < 0 || result.MinimumStock < 0 {
		return productInput{}, &APIError{Status: 400, Message: "El stock no puede ser negativo"}
	}
	return result, nil
}

func validateUpdateInput(input map[string]any) error {
	for _, field := range []string{"purchasePrice", "salePrice"} {
		if value, exists := input[field]; exists {
			numeric, ok := number(value)
			if !ok || numeric < 0 || numeric > 9999999999.99 || (field == "salePrice" && numeric <= 0) {
				return &APIError{Status: 400, Message: "El precio de producto es inválido"}
			}
		}
	}
	for _, field := range []string{"stock", "minimumStock"} {
		if value, exists := input[field]; exists {
			numeric, ok := number(value)
			if !ok || numeric < 0 || numeric != math.Trunc(numeric) || numeric > math.MaxInt32 {
				return &APIError{Status: 400, Message: "El stock debe ser un número entero no negativo"}
			}
		}
	}
	if name, ok := input["name"]; ok && len(strings.TrimSpace(stringValue(name))) < 3 {
		return &APIError{Status: 400, Message: "El nombre debe tener al menos 3 caracteres"}
	}
	if categoryID, ok := input["categoryId"]; ok && stringValue(categoryID) == "" {
		return &APIError{Status: 400, Message: "Debe seleccionar una categoría"}
	}
	if value, ok := input["nextArrivalDate"]; ok && value != nil && value != "" {
		if _, err := parseDate(value); err != nil {
			return &APIError{Status: 400, Message: "Fecha de llegada inválida"}
		}
	}
	return nil
}

func mergeProductInput(current productRow, input map[string]any) (productInput, error) {
	result := productInput{
		Code: current.Code, Name: current.Name, CategoryID: current.CategoryID, Unit: current.Unit,
		SN: valueOrEmpty(current.SN), ParentID: valueOrEmpty(current.ParentID),
		SupplierID: valueOrEmpty(current.SupplierID), BrandID: valueOrEmpty(current.BrandID),
		Brand: valueOrEmpty(current.BrandText), Model: valueOrEmpty(current.Model),
		Description: valueOrEmpty(current.Description), Photo: valueOrEmpty(current.Photo),
		Photos: current.Photos, PurchasePrice: current.PurchasePrice, SalePrice: current.SalePrice,
		Stock: current.Stock, MinimumStock: current.MinimumStock, Active: current.Active,
		NextArrivalDate: current.NextArrivalDate,
	}
	setString := func(field string, target *string) {
		if value, ok := input[field]; ok {
			*target = stringValue(value)
		}
	}
	setString("code", &result.Code)
	setString("name", &result.Name)
	setString("categoryId", &result.CategoryID)
	setString("unit", &result.Unit)
	setString("sn", &result.SN)
	setString("parentId", &result.ParentID)
	setString("supplierId", &result.SupplierID)
	setString("brandId", &result.BrandID)
	setString("brand", &result.Brand)
	setString("model", &result.Model)
	setString("description", &result.Description)
	setString("photo", &result.Photo)
	if value, ok := input["purchasePrice"]; ok {
		result.PurchasePrice, _ = number(value)
	}
	if value, ok := input["salePrice"]; ok {
		result.SalePrice, _ = number(value)
	}
	if value, ok := input["minimumStock"]; ok {
		numeric, _ := number(value)
		result.MinimumStock = int(numeric)
	}
	if value, ok := input["active"].(bool); ok {
		result.Active = value
	}
	if value, ok := input["photos"].([]any); ok {
		result.Photos = nil
		for _, photo := range value {
			if text, ok := photo.(string); ok {
				result.Photos = append(result.Photos, text)
			}
		}
	}
	if value, exists := input["nextArrivalDate"]; exists {
		result.NextArrivalDate = nil
		if value != nil && value != "" {
			date, err := parseDate(value)
			if err != nil {
				return productInput{}, &APIError{Status: 400, Message: "Fecha de llegada inválida"}
			}
			result.NextArrivalDate = &date
		}
	}
	return result, nil
}

func syncCatalogInventories(ctx context.Context, tx pgx.Tx, catalogID string) error {
	rows, err := tx.Query(ctx, `SELECT DISTINCT "branchId" FROM "products" WHERE "catalog_product_id"=$1`, catalogID)
	if err != nil {
		return err
	}
	branchIDs := make([]*string, 0)
	for rows.Next() {
		var branchID *string
		if err := rows.Scan(&branchID); err != nil {
			rows.Close()
			return err
		}
		branchIDs = append(branchIDs, branchID)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()
	for _, branchID := range branchIDs {
		var stock int
		var active bool
		if err := tx.QueryRow(ctx, `SELECT COALESCE(SUM(CASE WHEN "active" THEN "stock" ELSE 0 END),0)::int, BOOL_OR("active") FROM "products" WHERE "catalog_product_id"=$1 AND "branchId" IS NOT DISTINCT FROM $2`, catalogID, branchID).Scan(&stock, &active); err != nil {
			return err
		}
		status := "inactive"
		if active {
			status = "active"
		}
		var inventoryID string
		err := tx.QueryRow(ctx, `SELECT "id" FROM "product_branch_inventories" WHERE "product_catalog_id"=$1 AND "branch_id" IS NOT DISTINCT FROM $2 LIMIT 1`, catalogID, branchID).Scan(&inventoryID)
		if errors.Is(err, pgx.ErrNoRows) {
			inventoryID, err = newUUID()
			if err == nil {
				_, err = tx.Exec(ctx, `INSERT INTO "product_branch_inventories" ("id","product_catalog_id","branch_id","stock","status","created_at","updated_at") VALUES ($1,$2,$3,$4,$5,NOW(),NOW())`, inventoryID, catalogID, branchID, stock, status)
			}
		} else if err == nil {
			_, err = tx.Exec(ctx, `UPDATE "product_branch_inventories" SET "stock"=$2,"status"=$3,"updatedAt"=NOW() WHERE "id"=$1`, inventoryID, stock, status)
		}
		if err != nil {
			return err
		}
	}
	var activeProductID string
	err = tx.QueryRow(ctx, `SELECT "id" FROM "products" WHERE "catalog_product_id"=$1 AND "active"=TRUE ORDER BY "createdAt" DESC LIMIT 1`, catalogID).Scan(&activeProductID)
	if errors.Is(err, pgx.ErrNoRows) {
		_, err = tx.Exec(ctx, `UPDATE "product_catalogs" SET "active"=FALSE,"updated_at"=NOW() WHERE "id"=$1`, catalogID)
		return err
	}
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `UPDATE "product_catalogs" pc SET
		"code"=p."code","name"=p."name","category_id"=p."categoryId","purchase_price"=p."purchasePrice",
		"sale_price"=p."salePrice","minimum_stock"=p."minimumStock","unit"=p."unit",
		"supplier_id"=p."supplierId","brand_id"=p."brand_id","brand"=p."brand","model"=p."model",
		"next_arrival_date"=p."next_arrival_date","description"=p."description","photo"=p."photo",
		"photos"=p."photos","active"=TRUE,"updated_at"=NOW()
		FROM "products" p WHERE pc."id"=$1 AND p."id"=$2`, catalogID, activeProductID)
	return err
}

func parseDate(value any) (time.Time, error) {
	if date, ok := value.(time.Time); ok {
		return date, nil
	}
	text, ok := value.(string)
	if !ok {
		return time.Time{}, errors.New("invalid date")
	}
	for _, layout := range []string{time.RFC3339Nano, "2006-01-02", "2006-01-02T15:04:05.000Z07:00"} {
		if date, err := time.Parse(layout, text); err == nil {
			return date, nil
		}
	}
	return time.Time{}, errors.New("invalid date")
}

func stringValue(value any) string {
	if value == nil {
		return ""
	}
	text, _ := value.(string)
	return text
}

func nullable(value string) any {
	if value == "" {
		return nil
	}
	return value
}

func valueOrNumber(value any, fallback int) int {
	parsed, ok := number(value)
	if !ok {
		return fallback
	}
	return int(parsed)
}

func selectedBranchProduct(product map[string]any, productID string) map[string]any {
	if branches, ok := product["branchProducts"].([]map[string]any); ok {
		for _, branch := range branches {
			if branch["id"] == productID {
				return branch
			}
		}
	}
	return product
}

func newUUID() (string, error) {
	bytes := make([]byte, 16)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	bytes[6] = (bytes[6] & 0x0f) | 0x40
	bytes[8] = (bytes[8] & 0x3f) | 0x80
	return fmt.Sprintf("%s-%s-%s-%s-%s", hex.EncodeToString(bytes[0:4]), hex.EncodeToString(bytes[4:6]), hex.EncodeToString(bytes[6:8]), hex.EncodeToString(bytes[8:10]), hex.EncodeToString(bytes[10:16])), nil
}

func mustUUID() string {
	id, err := newUUID()
	if err != nil {
		return strconv.FormatInt(time.Now().UnixNano(), 10)
	}
	return id
}
