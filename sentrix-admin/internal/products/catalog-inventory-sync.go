package products

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
)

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
