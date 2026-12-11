package products

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

type fakeBackend struct {
	authorizations map[string]Authorization
	listResult     map[string]any
	listFilters    Filters
	listCalls      int
	createInput    map[string]any
	createUserID   string
}

func (backend *fakeBackend) Authorize(_ context.Context, _, resource, action string) (Authorization, error) {
	return backend.authorizations[resource+":"+action], nil
}

func (backend *fakeBackend) List(_ context.Context, filters Filters) (map[string]any, error) {
	backend.listCalls++
	backend.listFilters = filters
	return backend.listResult, nil
}

func (*fakeBackend) Get(context.Context, string, string) (map[string]any, bool, error) {
	return nil, false, nil
}

func (backend *fakeBackend) Create(_ context.Context, userID string, input map[string]any) (map[string]any, error) {
	backend.createInput = input
	backend.createUserID = userID
	return map[string]any{"id": "created"}, nil
}

func (*fakeBackend) Update(context.Context, string, string, map[string]any) (map[string]any, error) {
	return nil, nil
}

func (*fakeBackend) Delete(context.Context, string) (map[string]any, error) {
	return nil, nil
}

func (*fakeBackend) Stats(context.Context, Filters) (map[string]any, error) {
	return nil, nil
}

func (*fakeBackend) History(context.Context, string, int) ([]map[string]any, bool, error) {
	return nil, false, nil
}

func TestListStripsCostFieldsForNonAdministrator(t *testing.T) {
	product := map[string]any{
		"id": "product-1", "purchasePrice": 30.0, "installerPrice": 40.0, "customerPrice": 48.0,
		"branchProducts": []map[string]any{{"purchasePrice": 30.0, "installerPrice": 40.0}},
	}
	backend := &fakeBackend{
		authorizations: map[string]Authorization{"inventory:view": {Status: StatusAllowed}},
		listResult:     map[string]any{"data": []map[string]any{product}, "pagination": map[string]any{"total": 1}},
	}
	request := httptest.NewRequest(http.MethodGet, "/api/products", nil)
	response := httptest.NewRecorder()
	NewHandler(backend, ProductsEndpoint).ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
	}
	for _, key := range []string{"purchasePrice", "installerPrice", "customerPrice"} {
		if _, ok := product[key]; ok {
			t.Errorf("response still contains %s", key)
		}
	}
	branch := product["branchProducts"].([]map[string]any)[0]
	if _, ok := branch["purchasePrice"]; ok {
		t.Error("branch product still exposes purchasePrice")
	}
}

func TestListRejectsAnonymousAndUnauthorizedUsers(t *testing.T) {
	tests := []struct {
		name          string
		authorization Authorization
		wantStatus    int
	}{
		{name: "anonymous", authorization: Authorization{Status: StatusUnauthorized}, wantStatus: http.StatusUnauthorized},
		{name: "missing permission", authorization: Authorization{Status: StatusForbidden}, wantStatus: http.StatusForbidden},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			backend := &fakeBackend{authorizations: map[string]Authorization{"inventory:view": test.authorization}}
			response := httptest.NewRecorder()
			NewHandler(backend, ProductsEndpoint).ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/api/products", nil))
			if response.Code != test.wantStatus {
				t.Fatalf("status = %d, want %d", response.Code, test.wantStatus)
			}
			if backend.listCalls != 0 {
				t.Fatalf("list called %d times, want 0", backend.listCalls)
			}
		})
	}
}

func TestSalesReadAlwaysUsesAssignedBranch(t *testing.T) {
	backend := &fakeBackend{
		authorizations: map[string]Authorization{
			"inventory:view": {Status: StatusForbidden},
			"products:view":  {Status: StatusForbidden},
			"sales:view":     {Status: StatusAllowed, BranchID: "branch-assigned"},
		},
		listResult: map[string]any{"data": []map[string]any{}, "pagination": map[string]any{}},
	}
	request := httptest.NewRequest(http.MethodGet, "/api/products?branchId=branch-other", nil)
	response := httptest.NewRecorder()
	NewHandler(backend, ProductsEndpoint).ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
	}
	if backend.listFilters.BranchID != "branch-assigned" {
		t.Fatalf("branch filter = %q, want assigned branch", backend.listFilters.BranchID)
	}
}

func TestSalesReadWithoutAssignedBranchIsForbidden(t *testing.T) {
	backend := &fakeBackend{authorizations: map[string]Authorization{
		"inventory:view": {Status: StatusForbidden},
		"products:view":  {Status: StatusForbidden},
		"sales:view":     {Status: StatusAllowed},
	}}
	response := httptest.NewRecorder()
	NewHandler(backend, ProductsEndpoint).ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/api/products", nil))

	if response.Code != http.StatusForbidden {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusForbidden)
	}
	if backend.listCalls != 0 {
		t.Fatalf("list called %d times, want 0", backend.listCalls)
	}
}

func TestCreateUsesAuthenticatedUserID(t *testing.T) {
	backend := &fakeBackend{authorizations: map[string]Authorization{
		"inventory:create": {Status: StatusForbidden},
		"products:create":  {Status: StatusAllowed, UserID: "user-42"},
	}}
	request := httptest.NewRequest(http.MethodPost, "/api/products", strings.NewReader(`{"name":"Producto nuevo","createdByUserId":"attacker"}`))
	response := httptest.NewRecorder()
	NewHandler(backend, ProductsEndpoint).ServeHTTP(response, request)

	if response.Code != http.StatusCreated {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusCreated)
	}
	if backend.createUserID != "user-42" || backend.createInput["createdByUserId"] != "user-42" {
		t.Fatalf("create user = %q, input user = %v", backend.createUserID, backend.createInput["createdByUserId"])
	}
}

func TestMethodsOutsideRouteContractAreRejected(t *testing.T) {
	backend := &fakeBackend{}
	response := httptest.NewRecorder()
	NewHandler(backend, ProductStatsEndpoint).ServeHTTP(response, httptest.NewRequest(http.MethodPost, "/api/products/stats", nil))
	if response.Code != http.StatusMethodNotAllowed {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusMethodNotAllowed)
	}
}

func TestBuildConditionsUsesParameterizedFilters(t *testing.T) {
	filters := Filters{
		Search: "camera' OR TRUE --", CategoryID: "category-1", BranchID: "branch-1",
		CustomerPriceMultiplier: 1.2,
	}
	conditions, args := buildConditions(filters)
	joined := strings.Join(conditions, " AND ")
	if strings.Contains(joined, "camera'") || strings.Contains(joined, "TRUE --") {
		t.Fatalf("search text was interpolated into SQL: %s", joined)
	}
	if !strings.Contains(joined, `p."branchId" = $`) || !strings.Contains(joined, `p."categoryId" = $`) {
		t.Fatalf("missing category/branch filters: %s", joined)
	}
	if len(args) < 3 || args[0] != "%camera'%" {
		t.Fatalf("search args = %#v", args)
	}
}

func TestParseProductInputRejectsInvalidCreateFields(t *testing.T) {
	tests := []struct {
		name  string
		input map[string]any
	}{
		{name: "short name", input: map[string]any{"name": "TV", "categoryId": "c", "salePrice": float64(1)}},
		{name: "missing category", input: map[string]any{"name": "Camera", "salePrice": float64(1)}},
		{name: "nonpositive sale price", input: map[string]any{"name": "Camera", "categoryId": "c", "salePrice": float64(0)}},
		{name: "negative stock", input: map[string]any{"name": "Camera", "categoryId": "c", "salePrice": float64(1), "stock": float64(-1)}},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			if _, err := parseProductInput(test.input, true); err == nil {
				t.Fatal("expected validation error")
			}
		})
	}
}

func TestGroupedProductsAggregatesBranchesAndRetainsLatestBranchRow(t *testing.T) {
	code := "CAM-1"
	catalog := "catalog-1"
	branchA, branchB := "branch-a", "branch-b"
	branchAName, branchBName := "Centro", "Norte"
	rows := []productRow{
		{ID: "old", Code: code, Name: "Cámara", CatalogProductID: &catalog, BranchID: &branchA, BranchName: &branchAName, Stock: 4, MinimumStock: 5, SalePrice: 10, PurchasePrice: 7, CreatedAt: timeValue(1)},
		{ID: "new", Code: code, Name: "Cámara", CatalogProductID: &catalog, BranchID: &branchA, BranchName: &branchAName, Stock: 8, MinimumStock: 5, SalePrice: 10, PurchasePrice: 7, CreatedAt: timeValue(2)},
		{ID: "other", Code: code, Name: "Cámara", CatalogProductID: &catalog, BranchID: &branchB, BranchName: &branchBName, Stock: 2, MinimumStock: 3, SalePrice: 10, PurchasePrice: 7, CreatedAt: timeValue(1)},
	}
	grouped := groupProducts(rows, 1.2)
	if len(grouped) != 1 || grouped[0]["id"] != "new" || grouped[0]["totalStock"] != 10 || grouped[0]["branchCount"] != 2 || grouped[0]["lowStockBranchCount"] != 1 {
		t.Fatalf("unexpected grouped products: %#v", grouped)
	}
}

func TestNormalizePhotosPromotesAndDeduplicatesPrimary(t *testing.T) {
	images := normalizePhotos(" /main.jpg ", []string{"/main.jpg", "/other.jpg", "", "/other.jpg"})
	if images.primary != "/main.jpg" || len(images.all) != 2 || images.all[0] != "/main.jpg" || images.all[1] != "/other.jpg" {
		t.Fatalf("normalized photos = %#v", images)
	}
}

func TestRequestDecodeAcceptsOnlyJSONObjects(t *testing.T) {
	request := httptest.NewRequest(http.MethodPost, "/api/products", strings.NewReader(`[]`))
	if _, err := decodeObject(request); err == nil {
		t.Fatal("expected JSON object error")
	}
	var response map[string]any
	if err := json.Unmarshal([]byte(`{"ok":true}`), &response); err != nil {
		t.Fatal(err)
	}
}

func TestHistoryLimitDefaultsAndCapsRequests(t *testing.T) {
	tests := []struct {
		query string
		want  int
	}{
		{query: "", want: 80},
		{query: "limit=25", want: 25},
		{query: "limit=0", want: 80},
		{query: "limit=not-a-number", want: 80},
		{query: "limit=1000", want: 500},
	}
	for _, test := range tests {
		t.Run(test.query, func(t *testing.T) {
			request := httptest.NewRequest(http.MethodGet, "/api/products/id/history?"+test.query, nil)
			if got := historyLimit(request); got != test.want {
				t.Fatalf("historyLimit() = %d, want %d", got, test.want)
			}
		})
	}
}

func TestActivityChangeUsesMetadataForStockAndDetails(t *testing.T) {
	metadata := []byte(`{"oldValues":{"stock":3,"name":"Old","salePrice":10},"newValues":{"stock":7,"name":"New","salePrice":10}}`)
	fallback := "generic description"
	quantity, direction, detail := activityChange(metadata, &fallback, 0, "neutral")
	if quantity != 4 || direction != "in" || detail == nil || *detail != `Nombre ("Old" -> "New")` {
		t.Fatalf("activityChange() = (%d, %q, %v)", quantity, direction, detail)
	}
}

func timeValue(day int) time.Time {
	return time.Date(2026, time.January, day, 0, 0, 0, 0, time.UTC)
}
