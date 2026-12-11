package reportsanalytics

import (
	"math"
	"reflect"
	"testing"
	"time"
)

func TestCalculateAnalytics(t *testing.T) {
	saleDate := time.Date(2026, time.April, 24, 10, 0, 0, 0, time.UTC)
	dataset := Dataset{
		Sales: []Sale{
			{
				ClientID:   "client-1",
				Total:      100,
				Date:       saleDate,
				BranchName: "Central",
				Items: []SaleItem{{
					ProductID:        "product-1",
					ProductCatalogID: "catalog-1",
					Quantity:         2,
					Subtotal:         100,
					UnitCost:         -1,
				}},
			},
			{
				ClientID:   "client-1",
				Total:      80,
				Date:       saleDate.Add(2 * time.Hour),
				BranchName: "Central",
				Items: []SaleItem{{
					ProductID:        "product-1",
					ProductCatalogID: "catalog-1",
					Quantity:         1,
					Subtotal:         80,
					UnitCost:         25,
				}},
			},
		},
		TotalCompletedSalesCount: 2,
		TotalQuotationsCount:     4,
		WithdrawalCount:          2,
		WithdrawalQuantity:       5,
		WithdrawalsByReason:      []WithdrawalReason{{Reason: "uso interno", Quantity: 5}},
		CatalogPricing: map[string]Pricing{
			"catalog-1": {Name: "Sensor", PurchasePrice: 20, SalePrice: 50, Stock: 5},
		},
		ProductPricing: map[string]Pricing{
			"product-1": {Name: "Legacy name", PurchasePrice: 30, SalePrice: 60, Stock: 10},
		},
	}

	analytics := Calculate(dataset)

	if analytics.CustomerRetention != 100 {
		t.Errorf("customer retention = %v, want 100", analytics.CustomerRetention)
	}
	if analytics.AverageOrderValue != 90 {
		t.Errorf("average order value = %v, want 90", analytics.AverageOrderValue)
	}
	if analytics.ConversionRate != 50 {
		t.Errorf("conversion rate = %v, want 50", analytics.ConversionRate)
	}
	if len(analytics.TopSellingHours) != 2 || analytics.TopSellingHours[0].Hour != "06:00" {
		t.Errorf("unexpected top selling hours: %#v", analytics.TopSellingHours)
	}
	if len(analytics.SalesTrend) != 1 || analytics.SalesTrend[0].Date != "2026-04-24" || math.Abs(analytics.SalesTrend[0].Forecast-198) > 0.001 {
		t.Errorf("unexpected sales trend: %#v", analytics.SalesTrend)
	}
	if len(analytics.ProductPerformance) != 1 {
		t.Fatalf("got %d product performance entries, want 1", len(analytics.ProductPerformance))
	}
	product := analytics.ProductPerformance[0]
	if product.Product != "Sensor" || product.Sales != 180 || product.Profit != 115 || product.Stock != 5 || product.Quantity != 3 {
		t.Errorf("unexpected product performance: %#v", product)
	}
	if !reflect.DeepEqual(analytics.BranchPerformance, []BranchPerformance{{Branch: "Central", Sales: 180, Customers: 1, Orders: 2}}) {
		t.Errorf("unexpected branch performance: %#v", analytics.BranchPerformance)
	}
	if analytics.WithdrawalStats.Total != 2 || analytics.WithdrawalStats.Items != 5 {
		t.Errorf("unexpected withdrawal summary: %#v", analytics.WithdrawalStats)
	}
	if analytics.CustomerSegments[0].Segment != "Nuevo" {
		t.Errorf("customer segments are not sorted: %#v", analytics.CustomerSegments)
	}
}

func TestCalculateAnalyticsReturnsEmptyArraysAndZeroMetrics(t *testing.T) {
	analytics := Calculate(Dataset{})

	if analytics.CustomerRetention != 0 || analytics.AverageOrderValue != 0 || analytics.ConversionRate != 0 {
		t.Errorf("unexpected metrics for empty dataset: %#v", analytics)
	}
	if analytics.TopSellingHours == nil || analytics.SalesTrend == nil || analytics.ProductPerformance == nil || analytics.BranchPerformance == nil || analytics.WithdrawalStats.ByReason == nil {
		t.Errorf("empty collections must be JSON arrays, got %#v", analytics)
	}
}

func TestCalculateAnalyticsUsesSnapshotNameAndFallbackCost(t *testing.T) {
	analytics := Calculate(Dataset{
		Sales: []Sale{{
			Total: 45,
			Date:  time.Date(2026, time.April, 24, 8, 0, 0, 0, time.UTC),
			Items: []SaleItem{{
				ProductID:   "product-1",
				ProductName: "  Snapshot  ",
				Quantity:    2,
				Subtotal:    45,
				UnitCost:    -1,
			}},
		}},
		ProductPricing: map[string]Pricing{"product-1": {PurchasePrice: 10}},
	})

	if len(analytics.ProductPerformance) != 1 {
		t.Fatalf("got %d products, want 1", len(analytics.ProductPerformance))
	}
	product := analytics.ProductPerformance[0]
	if product.Product != "  Snapshot  " || product.Profit != 25 {
		t.Errorf("snapshot/fallback behavior changed: %#v", product)
	}
}

func TestCalculateAnalyticsUsesBoliviaDateAndHour(t *testing.T) {
	analytics := Calculate(Dataset{Sales: []Sale{{
		Total: 100,
		Date:  time.Date(2026, time.April, 25, 3, 30, 0, 0, time.UTC),
	}}})

	if len(analytics.SalesTrend) != 1 || analytics.SalesTrend[0].Date != "2026-04-24" {
		t.Errorf("sales trend date = %#v, want Bolivia date 2026-04-24", analytics.SalesTrend)
	}
	if len(analytics.TopSellingHours) != 1 || analytics.TopSellingHours[0].Hour != "23:00" {
		t.Errorf("top selling hours = %#v, want 23:00 Bolivia time", analytics.TopSellingHours)
	}
}

func TestCalculateAnalyticsSegmentsCustomersByPurchasesInPeriod(t *testing.T) {
	sales := []Sale{
		{ClientID: "vip", Total: 10},
		{ClientID: "vip", Total: 10},
		{ClientID: "vip", Total: 10},
		{ClientID: "vip", Total: 10},
		{ClientID: "vip", Total: 10},
		{ClientID: "regular", Total: 20},
		{ClientID: "regular", Total: 20},
		{ClientID: "new", Total: 30},
		{Total: 100},
	}

	analytics := Calculate(Dataset{Sales: sales})
	want := []CustomerSegment{
		{Segment: "Nuevo", Count: 1, Value: 30},
		{Segment: "Regular", Count: 1, Value: 40},
		{Segment: "VIP", Count: 1, Value: 50},
	}
	if !reflect.DeepEqual(analytics.CustomerSegments, want) {
		t.Errorf("customer segments = %#v, want %#v", analytics.CustomerSegments, want)
	}
}
