package products

import (
	"strings"
	"testing"
	"time"
)

func TestBuildConditionsBindsSearchAndFiltersInOrder(t *testing.T) {
	conditions, args := buildConditions(Filters{
		ProductID:               "product-1",
		CatalogProductID:        "catalog-1",
		Search:                  "CAM-1 1,20",
		SubcategoryID:           "subcategory-1",
		CategoryID:              "category-ignored",
		SupplierID:              "supplier-1",
		BrandID:                 "brand-1",
		BranchID:                "branch-1",
		LowStock:                true,
		CustomerPriceMultiplier: 1.2,
	})

	if len(conditions) != 9 {
		t.Fatalf("conditions count = %d, want 9: %#v", len(conditions), conditions)
	}
	if len(args) != 38 {
		t.Fatalf("args count = %d, want 38", len(args))
	}
	if args[0] != "product-1" || args[1] != "catalog-1" {
		t.Fatalf("leading arguments = %#v", args[:2])
	}
	if args[2] != "%CAM-1%" || args[16] != "%1,20%" {
		t.Fatalf("search patterns = %v and %v", args[2], args[16])
	}
	if args[30] != 1.2 || args[31] != 1 || args[32] != 1 || args[33] != 1.0 {
		t.Fatalf("numeric search arguments = %#v", args[30:34])
	}
	if args[34] != "subcategory-1" || args[35] != "supplier-1" || args[36] != "brand-1" || args[37] != "branch-1" {
		t.Fatalf("filter arguments = %#v", args[34:])
	}
	if !strings.Contains(conditions[3], `p."salePrice"::double precision = $31`) {
		t.Fatalf("numeric search condition missing placeholders: %s", conditions[3])
	}
	if conditions[len(conditions)-1] != `p."stock" <= p."minimumStock"` {
		t.Fatalf("low-stock condition = %q", conditions[len(conditions)-1])
	}
}

func TestBuildConditionsOmitsAllAndGroupedLowStockFilters(t *testing.T) {
	conditions, args := buildConditions(Filters{
		CategoryID: "all",
		SupplierID: "all",
		BrandID:    "all",
		BranchID:   "all",
		LowStock:   true,
		Grouped:    true,
	})

	if len(conditions) != 0 || len(args) != 0 {
		t.Fatalf("empty filters produced conditions=%#v args=%#v", conditions, args)
	}
}

func TestGroupProductsAggregatesStockAndKeepsLatestRowPerBranch(t *testing.T) {
	catalogID := "catalog-1"
	branchLaPaz := "branch-1"
	branchSantaCruz := "branch-2"
	nameLaPaz := "La Paz"
	nameSantaCruz := "Santa Cruz"
	earlier := time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC)
	later := earlier.Add(24 * time.Hour)

	products := groupProducts([]productRow{
		{
			ID: "p-later", Code: "CAM-1", Name: "Camera", CategoryID: "cat-1",
			CategoryName: "CCTV", CatalogProductID: &catalogID, BranchID: &branchLaPaz,
			BranchName: &nameLaPaz, SalePrice: 90, Stock: 4, MinimumStock: 5,
			Active: true, CreatedAt: later,
		},
		{
			ID: "p-earlier", Code: "CAM-1", Name: "Camera", CategoryID: "cat-1",
			CategoryName: "CCTV", CatalogProductID: &catalogID, BranchID: &branchLaPaz,
			BranchName: &nameLaPaz, SalePrice: 100, Stock: 10, MinimumStock: 2,
			Active: true, CreatedAt: earlier,
		},
		{
			ID: "p-santa-cruz", Code: "CAM-1", Name: "Camera", CategoryID: "cat-1",
			CategoryName: "CCTV", CatalogProductID: &catalogID, BranchID: &branchSantaCruz,
			BranchName: &nameSantaCruz, SalePrice: 110, Stock: 7, MinimumStock: 1,
			Active: false, CreatedAt: later,
		},
	}, 1.2)

	if len(products) != 1 {
		t.Fatalf("grouped products = %d, want 1", len(products))
	}
	group := products[0]
	if group["id"] != "p-later" || group["totalStock"] != 11 || group["branchCount"] != 2 {
		t.Fatalf("unexpected grouped result: %#v", group)
	}
	if group["activeBranchCount"] != 1 || group["lowStockBranchCount"] != 1 {
		t.Fatalf("unexpected grouped counts: %#v", group)
	}
	if group["salePrice"] != float64(90) || group["customerPrice"] != float64(108) {
		t.Fatalf("unexpected preferred product prices: %#v", group)
	}
	branches, ok := group["branchProducts"].([]map[string]any)
	if !ok || len(branches) != 2 || branches[0]["id"] != "p-later" {
		t.Fatalf("unexpected branches: %#v", group["branchProducts"])
	}
}
