package products

import (
	"context"
	"fmt"
	"math"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type productRow struct {
	ID, Code, Name, CategoryID, CategoryName string
	SN, ParentID, ParentName                 *string
	PurchasePrice, SalePrice                 float64
	Stock, MinimumStock                      int
	Unit                                     string
	SupplierID, SupplierName                 *string
	BranchID, BranchName, BranchType         *string
	BrandID, BrandName, BrandText            *string
	Model, Description, Photo                *string
	Photos                                   []string
	NextArrivalDate                          *time.Time
	Active                                   bool
	CreatedAt                                time.Time
	CatalogProductID, CreatedByUserID        *string
	CreatorFirstName, CreatorLastName        *string
}

func (backend *PostgresBackend) List(ctx context.Context, filters Filters) (map[string]any, error) {
	pool, err := backend.database(ctx)
	if err != nil {
		return nil, err
	}
	multiplier, err := customerPriceMultiplier(ctx, pool)
	if err != nil {
		return nil, err
	}
	filters.CustomerPriceMultiplier = multiplier
	rows, err := fetchProducts(ctx, pool, filters, true)
	if err != nil {
		return nil, err
	}
	page, limit := filters.Page, filters.Limit
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 50
	}
	if limit > 500 {
		limit = 500
	}
	products := make([]map[string]any, 0, len(rows))
	if filters.Grouped {
		products = groupProducts(rows, multiplier)
		if filters.LowStock {
			filtered := products[:0]
			for _, product := range products {
				if product["lowStockBranchCount"].(int) > 0 {
					filtered = append(filtered, product)
				}
			}
			products = filtered
		}
	} else {
		for _, row := range rows {
			products = append(products, withProductPrices(serializeProduct(row), multiplier))
		}
	}
	total := len(products)
	start := (page - 1) * limit
	if start > total {
		start = total
	}
	end := start + limit
	if end > total {
		end = total
	}
	return map[string]any{
		"data": products[start:end],
		"pagination": map[string]any{
			"total": total, "page": page, "limit": limit,
			"totalPages": int(math.Ceil(float64(total) / float64(limit))),
		},
	}, nil
}

func (backend *PostgresBackend) Get(ctx context.Context, id, branchID string) (map[string]any, bool, error) {
	pool, err := backend.database(ctx)
	if err != nil {
		return nil, false, err
	}
	rows, err := fetchProducts(ctx, pool, Filters{ProductID: id, Page: 1, Limit: 1}, true)
	if err != nil {
		return nil, false, err
	}
	if len(rows) == 0 {
		return nil, false, nil
	}
	selected := &rows[0]
	if branchID != "" && (selected.BranchID == nil || *selected.BranchID != branchID) {
		return nil, false, &APIError{Status: 403, Message: "No tienes acceso al producto de esta sucursal"}
	}
	groupRows := []productRow{*selected}
	if selected.CatalogProductID != nil && *selected.CatalogProductID != "" {
		groupRows, err = fetchProducts(ctx, pool, Filters{
			CatalogProductID: *selected.CatalogProductID, BranchID: branchID, Grouped: true,
		}, true)
		if err != nil {
			return nil, false, err
		}
	}
	multiplier, err := customerPriceMultiplier(ctx, pool)
	if err != nil {
		return nil, false, err
	}
	if selected.CatalogProductID != nil && *selected.CatalogProductID != "" {
		return groupProducts(groupRows, multiplier)[0], true, nil
	}
	return withProductPrices(serializeProduct(groupRows[0]), multiplier), true, nil
}

func (backend *PostgresBackend) Stats(ctx context.Context, filters Filters) (map[string]any, error) {
	pool, err := backend.database(ctx)
	if err != nil {
		return nil, err
	}
	filters.Grouped = true
	filters.CustomerPriceMultiplier, err = customerPriceMultiplier(ctx, pool)
	if err != nil {
		return nil, err
	}
	rows, err := fetchProducts(ctx, pool, filters, true)
	if err != nil {
		return nil, err
	}
	grouped := groupProducts(rows, filters.CustomerPriceMultiplier)
	var active, lowStock int
	var inventoryValue, potentialProfit float64
	for _, product := range grouped {
		if isActive, _ := product["active"].(bool); isActive {
			active++
		}
		lowCount, _ := product["lowStockBranchCount"].(int)
		if lowCount > 0 {
			lowStock++
		}
		stock, _ := number(product["totalStock"])
		purchasePrice, _ := number(product["purchasePrice"])
		salePrice, _ := number(product["salePrice"])
		inventoryValue += stock * purchasePrice
		potentialProfit += stock * (salePrice - purchasePrice)
	}
	return map[string]any{
		"total": len(grouped), "active": active, "lowStock": lowStock,
		"inventoryValue": inventoryValue, "potentialProfit": potentialProfit,
	}, nil
}

func fetchProducts(ctx context.Context, queryer interface {
	Query(context.Context, string, ...any) (pgx.Rows, error)
}, filters Filters, unpaginated bool) ([]productRow, error) {
	conditions, args := buildConditions(filters)
	if filters.ActiveOnly {
		conditions = append(conditions, `p."active" = TRUE`)
	}
	where := ""
	if len(conditions) > 0 {
		where = " WHERE " + strings.Join(conditions, " AND ")
	}
	query := `
		SELECT p."id", p."code", p."name", p."sn", p."categoryId", c."name",
		       p."parent_id", pc."name", p."purchasePrice"::double precision,
		       p."salePrice"::double precision, p."stock", p."minimumStock", p."unit",
		       p."supplierId", s."name", p."branchId", b."name", b."type",
		       p."brand_id", br."name", p."brand", p."model", p."description", p."photo",
		       COALESCE(p."photos", ARRAY[]::text[]), p."next_arrival_date", p."active", p."createdAt",
		       p."catalog_product_id", p."created_by_user_id", u."firstName", u."lastName"
		FROM "products" p
		JOIN "categories" c ON c."id" = p."categoryId"
		LEFT JOIN "categories" pc ON pc."id" = p."parent_id"
		LEFT JOIN "suppliers" s ON s."id" = p."supplierId"
		LEFT JOIN "branches" b ON b."id" = p."branchId"
		LEFT JOIN "brands" br ON br."id" = p."brand_id"
		LEFT JOIN "users" u ON u."id" = p."created_by_user_id"` + where + `
		ORDER BY p."name" ASC, p."createdAt" ASC`
	rows, err := queryer.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]productRow, 0)
	for rows.Next() {
		var product productRow
		if err := rows.Scan(
			&product.ID, &product.Code, &product.Name, &product.SN, &product.CategoryID,
			&product.CategoryName, &product.ParentID, &product.ParentName,
			&product.PurchasePrice, &product.SalePrice, &product.Stock, &product.MinimumStock,
			&product.Unit, &product.SupplierID, &product.SupplierName, &product.BranchID,
			&product.BranchName, &product.BranchType, &product.BrandID, &product.BrandName,
			&product.BrandText, &product.Model, &product.Description, &product.Photo,
			&product.Photos, &product.NextArrivalDate, &product.Active, &product.CreatedAt,
			&product.CatalogProductID, &product.CreatedByUserID, &product.CreatorFirstName,
			&product.CreatorLastName,
		); err != nil {
			return nil, err
		}
		result = append(result, product)
	}
	return result, rows.Err()
}

func buildConditions(filters Filters) ([]string, []any) {
	conditions := make([]string, 0)
	args := make([]any, 0)
	add := func(condition string, values ...any) {
		start := len(args)
		for _, value := range values {
			args = append(args, value)
		}
		for index := start; index < len(args); index++ {
			condition = strings.Replace(condition, "?", fmt.Sprintf("$%d", index+1), 1)
		}
		conditions = append(conditions, condition)
	}
	if filters.ProductID != "" {
		add(`p."id" = ?`, filters.ProductID)
	}
	if filters.CatalogProductID != "" {
		add(`p."catalog_product_id" = ?`, filters.CatalogProductID)
	}
	for _, term := range strings.Fields(filters.Search) {
		pattern := "%" + term + "%"
		search := `(
			p."name" ILIKE ? OR p."code" ILIKE ? OR COALESCE(p."sn", '') ILIKE ? OR
			COALESCE(p."brand", '') ILIKE ? OR COALESCE(br."name", '') ILIKE ? OR
			COALESCE(p."model", '') ILIKE ? OR COALESCE(p."description", '') ILIKE ? OR
			p."unit" ILIKE ? OR COALESCE(s."name", '') ILIKE ? OR c."name" ILIKE ? OR
			COALESCE(pc."name", '') ILIKE ? OR COALESCE(b."name", '') ILIKE ? OR
			COALESCE(u."firstName", '') ILIKE ? OR COALESCE(u."lastName", '') ILIKE ?`
		values := []any{pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern}
		if numeric, err := strconv.ParseFloat(strings.ReplaceAll(term, ",", "."), 64); err == nil {
			search += ` OR p."salePrice"::double precision = ? OR p."stock" = ? OR p."minimumStock" = ?`
			values = append(values, numeric, int(numeric), int(numeric))
			if filters.CustomerPriceMultiplier > 0 {
				installerPrice := math.Round((numeric/filters.CustomerPriceMultiplier+1e-10)*100) / 100
				search += ` OR p."salePrice"::double precision = ?`
				values = append(values, installerPrice)
			}
		}
		search += ")"
		add(search, values...)
	}
	if filters.SubcategoryID != "" && filters.SubcategoryID != "all" {
		add(`p."categoryId" = ?`, filters.SubcategoryID)
	} else if filters.CategoryID != "" && filters.CategoryID != "all" {
		add(`((p."categoryId" = ? AND p."parent_id" IS NULL) OR p."parent_id" = ?)`, filters.CategoryID, filters.CategoryID)
	}
	if filters.SupplierID != "" && filters.SupplierID != "all" {
		add(`p."supplierId" = ?`, filters.SupplierID)
	}
	if filters.BrandID != "" && filters.BrandID != "all" {
		add(`p."brand_id" = ?`, filters.BrandID)
	}
	if filters.BranchID != "" && filters.BranchID != "all" {
		add(`p."branchId" = ?`, filters.BranchID)
	}
	if filters.LowStock && !filters.Grouped {
		conditions = append(conditions, `p."stock" <= p."minimumStock"`)
	}
	return conditions, args
}

func customerPriceMultiplier(ctx context.Context, pool *pgxpool.Pool) (float64, error) {
	var multiplier float64
	err := pool.QueryRow(ctx, `SELECT "customer_price_multiplier"::double precision FROM "product_pricing_settings" WHERE "id" = 'global'`).Scan(&multiplier)
	if err == pgx.ErrNoRows {
		return 1.2, nil
	}
	return multiplier, err
}

func serializeProduct(product productRow) map[string]any {
	category := map[string]any{"id": product.CategoryID, "name": product.CategoryName}
	if product.ParentID != nil && product.ParentName != nil {
		category = map[string]any{"id": *product.ParentID, "name": *product.ParentName}
	}
	var subcategory any
	var subcategoryID any
	if product.ParentID != nil && product.ParentName != nil {
		subcategory = map[string]any{"id": product.CategoryID, "name": product.CategoryName}
		subcategoryID = product.CategoryID
	}
	var supplier any
	if product.SupplierID != nil {
		supplier = map[string]any{"id": *product.SupplierID, "name": valueOrEmpty(product.SupplierName)}
	}
	var branch any
	if product.BranchID != nil {
		branch = map[string]any{"id": *product.BranchID, "name": valueOrEmpty(product.BranchName), "type": product.BranchType}
	}
	brand := product.BrandText
	if product.BrandName != nil {
		brand = product.BrandName
	}
	var brandID any = product.BrandID
	return map[string]any{
		"id": product.ID, "code": product.Code, "name": product.Name, "sn": product.SN,
		"category": category, "categoryId": valueOr(product.ParentID, product.CategoryID),
		"parentId": product.ParentID, "subcategoryId": subcategoryID, "subcategory": subcategory,
		"purchasePrice": product.PurchasePrice, "salePrice": product.SalePrice,
		"stock": product.Stock, "minimumStock": product.MinimumStock, "unit": product.Unit,
		"supplierId": product.SupplierID, "supplier": supplier, "branchId": product.BranchID,
		"branchName": product.BranchName, "branchType": product.BranchType, "branch": branch,
		"brandId": brandID, "brand": brand, "brandText": product.BrandText, "model": product.Model,
		"nextArrivalDate": boliviaDateISO(product.NextArrivalDate), "description": product.Description,
		"photo": product.Photo, "photos": product.Photos, "active": product.Active,
		"createdAt": product.CreatedAt.UTC().Format(time.RFC3339Nano), "catalogProductId": product.CatalogProductID,
		"createdByUserId": product.CreatedByUserID, "createdByName": joinedName(product.CreatorFirstName, product.CreatorLastName),
	}
}

func groupProducts(rows []productRow, multiplier float64) []map[string]any {
	groups := make(map[string][]productRow)
	keys := make([]string, 0)
	for _, row := range rows {
		key := productGroupKey(row)
		if _, ok := groups[key]; !ok {
			keys = append(keys, key)
		}
		groups[key] = append(groups[key], row)
	}
	result := make([]map[string]any, 0, len(groups))
	for _, key := range keys {
		group := groups[key]
		sort.SliceStable(group, func(i, j int) bool { return compareProductRows(group[i], group[j]) < 0 })
		byBranch := make(map[string]productRow)
		for _, product := range group {
			branchKey := valueOrEmpty(product.BranchID)
			if branchKey == "" {
				branchKey = "no-branch:" + product.ID
			}
			existing, ok := byBranch[branchKey]
			if !ok || !product.CreatedAt.Before(existing.CreatedAt) {
				byBranch[branchKey] = product
			}
		}
		unique := make([]productRow, 0, len(byBranch))
		for _, product := range byBranch {
			unique = append(unique, product)
		}
		sort.SliceStable(unique, func(i, j int) bool { return compareProductRows(unique[i], unique[j]) < 0 })
		if len(unique) == 0 {
			continue
		}
		branchProducts := make([]map[string]any, 0, len(unique))
		var totalStock, activeCount, lowStockCount int
		for _, branchProduct := range unique {
			serialized := withProductPrices(serializeProduct(branchProduct), multiplier)
			branchProducts = append(branchProducts, serialized)
			totalStock += branchProduct.Stock
			if branchProduct.Active {
				activeCount++
			}
			if branchProduct.Stock <= branchProduct.MinimumStock {
				lowStockCount++
			}
		}
		product := withProductPrices(serializeProduct(unique[0]), multiplier)
		product["grouped"] = true
		product["totalStock"] = totalStock
		product["branchCount"] = len(unique)
		product["activeBranchCount"] = activeCount
		product["lowStockBranchCount"] = lowStockCount
		product["branchProducts"] = branchProducts
		result = append(result, product)
	}
	sort.SliceStable(result, func(i, j int) bool {
		return strings.ToLower(fmt.Sprint(result[i]["name"])) < strings.ToLower(fmt.Sprint(result[j]["name"]))
	})
	return result
}

func productGroupKey(product productRow) string {
	if product.CatalogProductID != nil && *product.CatalogProductID != "" {
		return "catalog:" + *product.CatalogProductID
	}
	code := strings.ToUpper(strings.TrimSpace(product.Code))
	if code == "" {
		return "legacy:" + product.ID
	}
	return strings.Join([]string{
		"code:" + code,
		"name:" + strings.ToUpper(strings.TrimSpace(product.Name)),
		"category:" + valueOr(product.ParentID, product.CategoryID),
		"brand:" + valueOr(product.BrandID, "no-brand"),
		"model:" + strings.ToUpper(valueOr(product.Model, "no-model")),
	}, "|")
}

func compareProductRows(left, right productRow) int {
	leftBranch, rightBranch := strings.ToLower(valueOrEmpty(left.BranchName)), strings.ToLower(valueOrEmpty(right.BranchName))
	if leftBranch != "" && rightBranch != "" && leftBranch != rightBranch {
		return strings.Compare(leftBranch, rightBranch)
	}
	if left.CreatedAt.Before(right.CreatedAt) {
		return -1
	}
	if left.CreatedAt.After(right.CreatedAt) {
		return 1
	}
	return 0
}

func withProductPrices(product map[string]any, multiplier float64) map[string]any {
	salePrice, _ := number(product["salePrice"])
	product["installerPrice"] = salePrice
	product["customerPrice"] = math.Round((salePrice*multiplier+1e-10)*100) / 100
	if branches, ok := product["branchProducts"].([]map[string]any); ok {
		priced := make([]map[string]any, 0, len(branches))
		for _, branch := range branches {
			priced = append(priced, withProductPrices(branch, multiplier))
		}
		product["branchProducts"] = priced
	}
	return product
}

func boliviaDateISO(value *time.Time) any {
	if value == nil {
		return nil
	}
	bolivia := time.FixedZone("America/La_Paz", -4*60*60)
	local := value.In(bolivia)
	return time.Date(local.Year(), local.Month(), local.Day(), 12, 0, 0, 0, bolivia).UTC().Format(time.RFC3339Nano)
}

func number(value any) (float64, bool) {
	switch typed := value.(type) {
	case float64:
		return typed, true
	case int:
		return float64(typed), true
	case int64:
		return float64(typed), true
	case string:
		parsed, err := strconv.ParseFloat(typed, 64)
		return parsed, err == nil
	default:
		return 0, false
	}
}

func joinedName(first, last *string) any {
	name := strings.TrimSpace(valueOrEmpty(first) + " " + valueOrEmpty(last))
	if name == "" {
		return nil
	}
	return name
}

func valueOrEmpty(value *string) string {
	if value == nil {
		return ""
	}
	return *value
}

func valueOr(value *string, fallback string) string {
	if value == nil || *value == "" {
		return fallback
	}
	return *value
}
