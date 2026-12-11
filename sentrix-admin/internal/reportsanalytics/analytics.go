package reportsanalytics

import (
	"sort"
	"strings"
	"time"
)

type Filters struct {
	StartDate string
	EndDate   string
	BranchID  string
}

type PerformanceMetrics struct {
	QueryBatchDurationMs    float64 `json:"queryBatchDurationMs,omitempty"`
	PricingLookupDurationMs float64 `json:"pricingLookupDurationMs,omitempty"`
	AggregationDurationMs   float64 `json:"aggregationDurationMs,omitempty"`
	SalesCount              int     `json:"salesCount,omitempty"`
	SaleItemsCount          int     `json:"saleItemsCount,omitempty"`
}

type Pricing struct {
	Name          string
	PurchasePrice float64
	SalePrice     float64
	Stock         int
}

type SaleItem struct {
	ProductID        string
	ProductCatalogID string
	Quantity         int
	Subtotal         float64
	UnitCost         float64
	ProductName      string
}

type Sale struct {
	ClientID   string
	Total      float64
	Date       time.Time
	BranchName string
	Items      []SaleItem
}

var boliviaLocation = time.FixedZone("America/La_Paz", -4*60*60)

type WithdrawalReason struct {
	Reason   string `json:"reason"`
	Quantity int64  `json:"quantity"`
}

type Dataset struct {
	Sales                    []Sale
	TotalCompletedSalesCount int64
	TotalQuotationsCount     int64
	WithdrawalCount          int64
	WithdrawalQuantity       int64
	WithdrawalsByReason      []WithdrawalReason
	ProductPricing           map[string]Pricing
	CatalogPricing           map[string]Pricing
}

type HourSales struct {
	Hour  string  `json:"hour"`
	Sales float64 `json:"sales"`
}

type TrendDay struct {
	Date     string  `json:"date"`
	Sales    float64 `json:"sales"`
	Forecast float64 `json:"forecast"`
}

type CustomerSegment struct {
	Segment string  `json:"segment"`
	Count   int     `json:"count"`
	Value   float64 `json:"value"`
}

type ProductPerformance struct {
	Product  string  `json:"product"`
	Sales    float64 `json:"sales"`
	Profit   float64 `json:"profit"`
	Stock    int     `json:"stock"`
	Quantity int     `json:"quantity"`
}

type BranchPerformance struct {
	Branch    string  `json:"branch"`
	Sales     float64 `json:"sales"`
	Customers int     `json:"customers"`
	Orders    int     `json:"orders"`
}

type WithdrawalStats struct {
	Total    int64              `json:"total"`
	Items    int64              `json:"items"`
	ByReason []WithdrawalReason `json:"byReason"`
}

type Analytics struct {
	CustomerRetention  float64              `json:"customerRetention"`
	AverageOrderValue  float64              `json:"averageOrderValue"`
	ConversionRate     float64              `json:"conversionRate"`
	TopSellingHours    []HourSales          `json:"topSellingHours"`
	SalesTrend         []TrendDay           `json:"salesTrend"`
	CustomerSegments   []CustomerSegment    `json:"customerSegments"`
	ProductPerformance []ProductPerformance `json:"productPerformance"`
	BranchPerformance  []BranchPerformance  `json:"branchPerformance"`
	WithdrawalStats    WithdrawalStats      `json:"withdrawalStats"`
}

func Calculate(dataset Dataset) Analytics {
	clientPurchases := make(map[string]int)
	clientSales := make(map[string]float64)
	for _, sale := range dataset.Sales {
		if sale.ClientID != "" {
			clientPurchases[sale.ClientID]++
			clientSales[sale.ClientID] += sale.Total
		}
	}

	repeatCustomers := 0
	for _, purchases := range clientPurchases {
		if purchases > 1 {
			repeatCustomers++
		}
	}

	totalCustomers := len(clientPurchases)
	var customerRetention float64
	if totalCustomers > 0 {
		customerRetention = float64(repeatCustomers) / float64(totalCustomers) * 100
	}

	customerSegments := map[string]CustomerSegment{
		"VIP":     {Segment: "VIP"},
		"Regular": {Segment: "Regular"},
		"Nuevo":   {Segment: "Nuevo"},
	}
	for clientID, purchases := range clientPurchases {
		segmentName := "Nuevo"
		if purchases >= 5 {
			segmentName = "VIP"
		} else if purchases >= 2 {
			segmentName = "Regular"
		}
		segment := customerSegments[segmentName]
		segment.Count++
		segment.Value += clientSales[clientID]
		customerSegments[segmentName] = segment
	}
	customerSegmentList := []CustomerSegment{
		customerSegments["VIP"],
		customerSegments["Regular"],
		customerSegments["Nuevo"],
	}

	var totalSales float64
	for _, sale := range dataset.Sales {
		totalSales += sale.Total
	}

	var averageOrderValue float64
	if len(dataset.Sales) > 0 {
		averageOrderValue = totalSales / float64(len(dataset.Sales))
	}

	var conversionRate float64
	if dataset.TotalQuotationsCount > 0 {
		conversionRate = float64(dataset.TotalCompletedSalesCount) / float64(dataset.TotalQuotationsCount) * 100
	}

	hours := make(map[string]float64)
	salesByDay := make(map[string]float64)
	products := make(map[string]ProductPerformance)
	branches := make(map[string]*branchAggregate)

	for _, sale := range dataset.Sales {
		localDate := sale.Date.In(boliviaLocation)
		hour := localDate.Format("15") + ":00"
		hours[hour] += sale.Total

		day := localDate.Format("2006-01-02")
		salesByDay[day] += sale.Total

		for _, item := range sale.Items {
			pricing, hasPricing := resolvePricing(item, dataset)
			name := item.ProductName
			if strings.TrimSpace(name) == "" {
				name = pricing.Name
			}
			if strings.TrimSpace(name) == "" {
				name = "Desconocido"
			}

			product, exists := products[name]
			if !exists {
				product = ProductPerformance{Product: name}
			}

			unitCost := item.UnitCost
			if unitCost < 0 {
				unitCost = pricing.PurchasePrice
			}
			product.Sales += item.Subtotal
			product.Profit += item.Subtotal - float64(item.Quantity)*unitCost
			if hasPricing && pricing.Stock != 0 {
				product.Stock = pricing.Stock
			}
			product.Quantity += item.Quantity
			products[name] = product
		}

		branchName := sale.BranchName
		if branchName == "" {
			branchName = "Sin sucursal"
		}
		branch, exists := branches[branchName]
		if !exists {
			branch = &branchAggregate{customers: make(map[string]struct{})}
			branches[branchName] = branch
		}
		branch.sales += sale.Total
		branch.orders++
		if sale.ClientID != "" {
			branch.customers[sale.ClientID] = struct{}{}
		}
	}

	result := Analytics{
		CustomerRetention:  customerRetention,
		AverageOrderValue:  averageOrderValue,
		ConversionRate:     conversionRate,
		TopSellingHours:    make([]HourSales, 0, len(hours)),
		SalesTrend:         make([]TrendDay, 0, len(salesByDay)),
		CustomerSegments:   customerSegmentList,
		ProductPerformance: make([]ProductPerformance, 0, len(products)),
		BranchPerformance:  make([]BranchPerformance, 0, len(branches)),
		WithdrawalStats: WithdrawalStats{
			Total:    dataset.WithdrawalCount,
			Items:    dataset.WithdrawalQuantity,
			ByReason: append([]WithdrawalReason{}, dataset.WithdrawalsByReason...),
		},
	}
	for index := range result.WithdrawalStats.ByReason {
		if strings.TrimSpace(result.WithdrawalStats.ByReason[index].Reason) == "" {
			result.WithdrawalStats.ByReason[index].Reason = "Sin motivo"
		}
	}

	for hour, sales := range hours {
		result.TopSellingHours = append(result.TopSellingHours, HourSales{Hour: hour, Sales: sales})
	}
	sort.Slice(result.TopSellingHours, func(i, j int) bool {
		if result.TopSellingHours[i].Sales == result.TopSellingHours[j].Sales {
			return result.TopSellingHours[i].Hour < result.TopSellingHours[j].Hour
		}
		return result.TopSellingHours[i].Sales > result.TopSellingHours[j].Sales
	})
	if len(result.TopSellingHours) > 12 {
		result.TopSellingHours = result.TopSellingHours[:12]
	}
	sort.Slice(result.TopSellingHours, func(i, j int) bool {
		return result.TopSellingHours[i].Hour < result.TopSellingHours[j].Hour
	})

	for date, sales := range salesByDay {
		result.SalesTrend = append(result.SalesTrend, TrendDay{Date: date, Sales: sales, Forecast: sales * 1.1})
	}
	sort.Slice(result.SalesTrend, func(i, j int) bool {
		return result.SalesTrend[i].Date < result.SalesTrend[j].Date
	})

	for _, product := range products {
		result.ProductPerformance = append(result.ProductPerformance, product)
	}
	sort.Slice(result.ProductPerformance, func(i, j int) bool {
		if result.ProductPerformance[i].Sales == result.ProductPerformance[j].Sales {
			return result.ProductPerformance[i].Product < result.ProductPerformance[j].Product
		}
		return result.ProductPerformance[i].Sales > result.ProductPerformance[j].Sales
	})
	if len(result.ProductPerformance) > 10 {
		result.ProductPerformance = result.ProductPerformance[:10]
	}

	for name, branch := range branches {
		result.BranchPerformance = append(result.BranchPerformance, BranchPerformance{
			Branch:    name,
			Sales:     branch.sales,
			Customers: len(branch.customers),
			Orders:    branch.orders,
		})
	}
	sort.Slice(result.BranchPerformance, func(i, j int) bool {
		return result.BranchPerformance[i].Branch < result.BranchPerformance[j].Branch
	})

	sort.Slice(result.CustomerSegments, func(i, j int) bool {
		return result.CustomerSegments[i].Segment < result.CustomerSegments[j].Segment
	})
	sort.Slice(result.WithdrawalStats.ByReason, func(i, j int) bool {
		return result.WithdrawalStats.ByReason[i].Reason < result.WithdrawalStats.ByReason[j].Reason
	})

	return result
}

type branchAggregate struct {
	sales     float64
	orders    int
	customers map[string]struct{}
}

func resolvePricing(item SaleItem, dataset Dataset) (Pricing, bool) {
	if item.ProductCatalogID != "" {
		if pricing, ok := dataset.CatalogPricing[item.ProductCatalogID]; ok {
			return pricing, true
		}
	}
	pricing, ok := dataset.ProductPricing[item.ProductID]
	return pricing, ok
}
