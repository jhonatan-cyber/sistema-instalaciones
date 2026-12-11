package reportsanalytics

import (
	"context"
	"errors"
	"fmt"
	"net/url"
	"os"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	StatusUnauthorized = 401
	StatusForbidden    = 403
	StatusAllowed      = 200
)

type Backend interface {
	Authorize(ctx context.Context, sessionID string) (Authorization, error)
	GetAnalytics(ctx context.Context, filters Filters, metrics *PerformanceMetrics) (Analytics, error)
}

type Authorization struct {
	Status   int
	IsAdmin  bool
	BranchID string
}

type PostgresBackend struct {
	pool *pgxpool.Pool
}

func NewPostgresBackend(pool *pgxpool.Pool) *PostgresBackend {
	return &PostgresBackend{pool: pool}
}

func (backend *PostgresBackend) Authorize(ctx context.Context, sessionID string) (Authorization, error) {
	if sessionID == "" {
		return Authorization{Status: StatusUnauthorized}, nil
	}

	pool, err := backend.database(ctx)
	if err != nil {
		return Authorization{}, err
	}

	var userStatus string
	var roleName string
	var roleStatus string
	var permissions []string
	var lastSeenAt time.Time
	var branchID string
	err = pool.QueryRow(ctx, `
		SELECT u."status", COALESCE(r."name", ''), COALESCE(r."status", ''),
		       COALESCE(r."permissions", ARRAY[]::text[]), us."lastSeenAt", COALESCE(u."branchId", '')
		FROM "user_sessions" us
		JOIN "users" u ON u."id" = us."userId"
		LEFT JOIN "roles" r ON r."id" = u."roleId"
		WHERE us."sessionId" = $1
		  AND us."isActive" = TRUE
		  AND us."expiresAt" > NOW()
	`, sessionID).Scan(&userStatus, &roleName, &roleStatus, &permissions, &lastSeenAt, &branchID)
	if errors.Is(err, pgx.ErrNoRows) {
		return Authorization{Status: StatusUnauthorized}, nil
	}
	if err != nil {
		return Authorization{}, err
	}

	if userStatus != "active" || roleStatus == "inactive" {
		return Authorization{Status: StatusUnauthorized}, nil
	}

	if time.Since(lastSeenAt) > 5*time.Minute {
		_, _ = pool.Exec(ctx, `
			UPDATE "user_sessions" SET "lastSeenAt" = NOW()
			WHERE "sessionId" = $1
		`, sessionID)
	}

	if !hasReportsViewPermission(roleName, permissions) {
		return Authorization{Status: StatusForbidden}, nil
	}

	return Authorization{
		Status:   StatusAllowed,
		IsAdmin:  isAdministratorRoleName(roleName),
		BranchID: branchID,
	}, nil
}

func isAdministratorRoleName(roleName string) bool {
	normalizedRole := strings.ToLower(strings.TrimSpace(roleName))
	return normalizedRole == "admin" || normalizedRole == "administrador"
}

func hasReportsViewPermission(roleName string, permissions []string) bool {
	if isAdministratorRoleName(roleName) {
		return true
	}
	for _, permission := range permissions {
		if permission == "reports:view" {
			return true
		}
	}
	return false
}

func (backend *PostgresBackend) GetAnalytics(ctx context.Context, filters Filters, metrics *PerformanceMetrics) (Analytics, error) {
	pool, err := backend.database(ctx)
	if err != nil {
		return Analytics{}, err
	}

	dateBounds, err := parseDateBounds(filters)
	if err != nil {
		return Analytics{}, err
	}

	dataset := Dataset{
		Sales:               make([]Sale, 0),
		WithdrawalsByReason: make([]WithdrawalReason, 0),
		ProductPricing:      make(map[string]Pricing),
		CatalogPricing:      make(map[string]Pricing),
	}

	queryStartedAt := time.Now()
	if err := loadBaseDataset(ctx, pool, filters, dateBounds, &dataset); err != nil {
		return Analytics{}, err
	}
	if metrics != nil {
		metrics.QueryBatchDurationMs = elapsedMilliseconds(queryStartedAt)
		metrics.SalesCount = len(dataset.Sales)
		for _, sale := range dataset.Sales {
			metrics.SaleItemsCount += len(sale.Items)
		}
	}

	pricingStartedAt := time.Now()
	if err := loadPricing(ctx, pool, &dataset); err != nil {
		return Analytics{}, err
	}
	if metrics != nil {
		metrics.PricingLookupDurationMs = elapsedMilliseconds(pricingStartedAt)
	}

	aggregationStartedAt := time.Now()
	analytics := Calculate(dataset)
	if metrics != nil {
		metrics.AggregationDurationMs = elapsedMilliseconds(aggregationStartedAt)
	}

	return analytics, nil
}

func (backend *PostgresBackend) database(ctx context.Context) (*pgxpool.Pool, error) {
	if backend.pool != nil {
		return backend.pool, nil
	}
	return sharedDatabase(ctx)
}

var (
	databaseOnce sync.Once
	databasePool *pgxpool.Pool
	databaseErr  error
)

func sharedDatabase(ctx context.Context) (*pgxpool.Pool, error) {
	databaseOnce.Do(func() {
		dsn := os.Getenv("DATABASE_URL")
		if dsn == "" {
			databaseErr = errors.New("DATABASE_URL is required")
			return
		}

		dsn, databaseErr = postgresDriverURL(dsn)
		if databaseErr != nil {
			return
		}

		config, err := pgxpool.ParseConfig(dsn)
		if err != nil {
			databaseErr = fmt.Errorf("parse DATABASE_URL: %w", err)
			return
		}
		config.MaxConns = 8

		databasePool, databaseErr = pgxpool.NewWithConfig(context.Background(), config)
	})
	if databaseErr != nil {
		return nil, databaseErr
	}
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	return databasePool, nil
}

func postgresDriverURL(dsn string) (string, error) {
	parsed, err := url.Parse(dsn)
	if err != nil {
		return "", fmt.Errorf("parse DATABASE_URL: %w", err)
	}
	if parsed.Scheme != "postgres" && parsed.Scheme != "postgresql" {
		return "", errors.New("DATABASE_URL must use PostgreSQL")
	}

	query := parsed.Query()
	for _, parameter := range []string{"connection_limit", "pool_timeout", "schema", "pgbouncer", "sslaccept"} {
		query.Del(parameter)
	}
	parsed.RawQuery = query.Encode()
	return parsed.String(), nil
}

type dateRange struct {
	start time.Time
	end   time.Time
}

func parseDateBounds(filters Filters) (*dateRange, error) {
	if filters.StartDate == "" || filters.EndDate == "" {
		return nil, nil
	}

	startDate, err := time.Parse("2006-01-02", filters.StartDate)
	if err != nil {
		return nil, fmt.Errorf("invalid analytics start date: %w", err)
	}
	endDate, err := time.Parse("2006-01-02", filters.EndDate)
	if err != nil {
		return nil, fmt.Errorf("invalid analytics end date: %w", err)
	}

	start := time.Date(startDate.Year(), startDate.Month(), startDate.Day(), 4, 0, 0, 0, time.UTC)
	end := time.Date(endDate.Year(), endDate.Month(), endDate.Day()+1, 4, 0, 0, 0, time.UTC).Add(-time.Millisecond)
	return &dateRange{start: start, end: end}, nil
}

func filterClauses(dateColumn, branchColumn string, filters Filters, dateBounds *dateRange) ([]string, []any) {
	conditions := make([]string, 0, 3)
	args := make([]any, 0, 3)
	if dateBounds != nil {
		args = append(args, dateBounds.start, dateBounds.end)
		conditions = append(conditions, fmt.Sprintf("%s >= $%d AND %s <= $%d", dateColumn, len(args)-1, dateColumn, len(args)))
	}
	if filters.BranchID != "" && branchColumn != "" {
		args = append(args, filters.BranchID)
		conditions = append(conditions, fmt.Sprintf("%s = $%d", branchColumn, len(args)))
	}
	return conditions, args
}

func salesFilterClauses(filters Filters, dateBounds *dateRange) ([]string, []any) {
	return filterClauses(`s."date"`, `s."branchId"`, filters, dateBounds)
}

func whereSQL(conditions []string) string {
	if len(conditions) == 0 {
		return ""
	}
	return " WHERE " + strings.Join(conditions, " AND ")
}

func loadBaseDataset(ctx context.Context, pool *pgxpool.Pool, filters Filters, bounds *dateRange, dataset *Dataset) error {
	var waitGroup sync.WaitGroup
	var errorOnce sync.Once
	var queryError error
	run := func(query func() error) {
		waitGroup.Add(1)
		go func() {
			defer waitGroup.Done()
			if err := query(); err != nil {
				errorOnce.Do(func() { queryError = err })
			}
		}()
	}

	run(func() error { return querySales(ctx, pool, filters, bounds, dataset) })
	run(func() error { return queryCompletedSalesCount(ctx, pool, filters, bounds, dataset) })
	run(func() error { return queryQuotationsCount(ctx, pool, filters, bounds, dataset) })
	run(func() error { return queryWithdrawalSummary(ctx, pool, filters, bounds, dataset) })
	run(func() error { return queryWithdrawalsByReason(ctx, pool, filters, bounds, dataset) })
	waitGroup.Wait()
	return queryError
}

func querySales(ctx context.Context, pool *pgxpool.Pool, filters Filters, bounds *dateRange, dataset *Dataset) error {
	conditions, args := salesFilterClauses(filters, bounds)
	query := `
		SELECT s."id", COALESCE(s."clientId", ''), s."total"::double precision,
		       s."date", COALESCE(b."name", ''), COALESCE(si."id", ''),
		       COALESCE(si."productId", ''), COALESCE(si."productCatalogId", ''),
		       COALESCE(si."quantity", 0), COALESCE(si."subtotal"::double precision, 0),
		       COALESCE(si."unit_cost"::double precision, -1), COALESCE(si."product_name", '')
		FROM "sales" s
		LEFT JOIN "branches" b ON b."id" = s."branchId"
		LEFT JOIN "sale_items" si ON si."saleId" = s."id"
	` + whereSQL(conditions) + `
		ORDER BY s."createdAt", s."id", si."id"
	`

	rows, err := pool.Query(ctx, query, args...)
	if err != nil {
		return err
	}
	defer rows.Close()

	indices := make(map[string]int)
	for rows.Next() {
		var saleID string
		var sale Sale
		var itemID string
		var item SaleItem
		if err := rows.Scan(
			&saleID,
			&sale.ClientID,
			&sale.Total,
			&sale.Date,
			&sale.BranchName,
			&itemID,
			&item.ProductID,
			&item.ProductCatalogID,
			&item.Quantity,
			&item.Subtotal,
			&item.UnitCost,
			&item.ProductName,
		); err != nil {
			return err
		}

		index, exists := indices[saleID]
		if !exists {
			index = len(dataset.Sales)
			indices[saleID] = index
			dataset.Sales = append(dataset.Sales, sale)
		}
		if itemID != "" {
			dataset.Sales[index].Items = append(dataset.Sales[index].Items, item)
		}
	}
	return rows.Err()
}

func queryCompletedSalesCount(ctx context.Context, pool *pgxpool.Pool, filters Filters, bounds *dateRange, dataset *Dataset) error {
	conditions, args := salesFilterClauses(filters, bounds)
	conditions = append(conditions, `s."status" = 'completada'`)
	return pool.QueryRow(ctx, `SELECT COUNT(*) FROM "sales" s`+whereSQL(conditions), args...).Scan(&dataset.TotalCompletedSalesCount)
}

func queryQuotationsCount(ctx context.Context, pool *pgxpool.Pool, filters Filters, bounds *dateRange, dataset *Dataset) error {
	branchColumn := ""
	if filters.BranchID != "" {
		branchColumn = `u."branchId"`
	}
	conditions, args := filterClauses(`q."createdAt"`, branchColumn, filters, bounds)
	query := `SELECT COUNT(*) FROM "quotations" q`
	if branchColumn != "" {
		query += ` JOIN "users" u ON u."id" = q."sellerUserId"`
	}
	return pool.QueryRow(ctx, query+whereSQL(conditions), args...).Scan(&dataset.TotalQuotationsCount)
}

func queryWithdrawalSummary(ctx context.Context, pool *pgxpool.Pool, filters Filters, bounds *dateRange, dataset *Dataset) error {
	conditions, args := filterClauses(`w."date"`, `w."branchId"`, filters, bounds)
	return pool.QueryRow(ctx, `
		SELECT COUNT(*), COALESCE(SUM(w."quantity"), 0)::bigint
		FROM "withdrawals" w
	`+whereSQL(conditions), args...).Scan(&dataset.WithdrawalCount, &dataset.WithdrawalQuantity)
}

func queryWithdrawalsByReason(ctx context.Context, pool *pgxpool.Pool, filters Filters, bounds *dateRange, dataset *Dataset) error {
	conditions, args := filterClauses(`w."date"`, `w."branchId"`, filters, bounds)
	rows, err := pool.Query(ctx, `
		SELECT w."reason", COALESCE(SUM(w."quantity"), 0)::bigint
		FROM "withdrawals" w
	`+whereSQL(conditions)+`
		GROUP BY w."reason"
		ORDER BY w."reason"
	`, args...)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var reason WithdrawalReason
		if err := rows.Scan(&reason.Reason, &reason.Quantity); err != nil {
			return err
		}
		dataset.WithdrawalsByReason = append(dataset.WithdrawalsByReason, reason)
	}
	return rows.Err()
}

func loadPricing(ctx context.Context, pool *pgxpool.Pool, dataset *Dataset) error {
	productIDs := make([]string, 0)
	catalogIDs := make([]string, 0)
	for _, sale := range dataset.Sales {
		for _, item := range sale.Items {
			productIDs = append(productIDs, item.ProductID)
			catalogIDs = append(catalogIDs, item.ProductCatalogID)
		}
	}
	productIDs = uniqueIDs(productIDs)
	catalogIDs = uniqueIDs(catalogIDs)

	var waitGroup sync.WaitGroup
	var errorOnce sync.Once
	var queryError error
	run := func(query func() error) {
		waitGroup.Add(1)
		go func() {
			defer waitGroup.Done()
			if err := query(); err != nil {
				errorOnce.Do(func() { queryError = err })
			}
		}()
	}
	if len(productIDs) > 0 {
		run(func() error { return queryProductPricing(ctx, pool, productIDs, dataset) })
	}
	if len(catalogIDs) > 0 {
		run(func() error { return queryCatalogPricing(ctx, pool, catalogIDs, dataset) })
	}
	waitGroup.Wait()
	return queryError
}

func queryProductPricing(ctx context.Context, pool *pgxpool.Pool, ids []string, dataset *Dataset) error {
	rows, err := pool.Query(ctx, `
		SELECT p."id", COALESCE(c."name", p."name"),
		       COALESCE(c."purchase_price", p."purchasePrice")::double precision,
		       COALESCE(c."sale_price", p."salePrice")::double precision, p."stock"
		FROM "products" p
		LEFT JOIN "product_catalogs" c ON c."id" = p."catalog_product_id"
		WHERE p."id" = ANY($1::text[])
	`, ids)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var id string
		var pricing Pricing
		if err := rows.Scan(&id, &pricing.Name, &pricing.PurchasePrice, &pricing.SalePrice, &pricing.Stock); err != nil {
			return err
		}
		dataset.ProductPricing[id] = pricing
	}
	return rows.Err()
}

func queryCatalogPricing(ctx context.Context, pool *pgxpool.Pool, ids []string, dataset *Dataset) error {
	rows, err := pool.Query(ctx, `
		SELECT c."id", c."name", c."purchase_price"::double precision,
		       c."sale_price"::double precision, COALESCE(i."stock", 0)::integer
		FROM "product_catalogs" c
		LEFT JOIN (
			SELECT "product_catalog_id", SUM("stock") AS "stock"
			FROM "product_branch_inventories"
			WHERE "product_catalog_id" = ANY($1::text[])
			GROUP BY "product_catalog_id"
		) i ON i."product_catalog_id" = c."id"
		WHERE c."id" = ANY($1::text[])
	`, ids)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var id string
		var pricing Pricing
		if err := rows.Scan(&id, &pricing.Name, &pricing.PurchasePrice, &pricing.SalePrice, &pricing.Stock); err != nil {
			return err
		}
		dataset.CatalogPricing[id] = pricing
	}
	return rows.Err()
}

func uniqueIDs(ids []string) []string {
	seen := make(map[string]struct{}, len(ids))
	unique := make([]string, 0, len(ids))
	for _, id := range ids {
		if id == "" {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		unique = append(unique, id)
	}
	sort.Strings(unique)
	return unique
}

func elapsedMilliseconds(start time.Time) float64 {
	return roundedMilliseconds(time.Since(start))
}
