package reportsanalytics

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type fakeBackend struct {
	authorizeStatus int
	authorizeError  error
	analyticsError  error
	sessionID       string
	branchID        string
	isAdmin         bool
	filters         Filters
	analyticsCalls  int
	analytics       Analytics
}

func (backend *fakeBackend) Authorize(_ context.Context, sessionID string) (Authorization, error) {
	backend.sessionID = sessionID
	return Authorization{
		Status:   backend.authorizeStatus,
		IsAdmin:  backend.isAdmin,
		BranchID: backend.branchID,
	}, backend.authorizeError
}

func (backend *fakeBackend) GetAnalytics(_ context.Context, filters Filters, metrics *PerformanceMetrics) (Analytics, error) {
	backend.analyticsCalls++
	backend.filters = filters
	*metrics = PerformanceMetrics{
		QueryBatchDurationMs:    12.5,
		PricingLookupDurationMs: 3.2,
		AggregationDurationMs:   1.8,
		SalesCount:              0,
		SaleItemsCount:          3,
	}
	return backend.analytics, backend.analyticsError
}

func TestAnalyticsHandlerReturnsDataAndKeepsFiltersOutOfLogs(t *testing.T) {
	backend := &fakeBackend{
		authorizeStatus: StatusAllowed,
		analytics: Analytics{
			CustomerRetention: 10,
			AverageOrderValue: 90,
			TopSellingHours:   []HourSales{},
			SalesTrend:        []TrendDay{},
			CustomerSegments:  []CustomerSegment{},
			ProductPerformance: []ProductPerformance{{
				Product: "Producto 1", Sales: 100, Profit: 40, Stock: 4, Quantity: 2,
			}},
			BranchPerformance: []BranchPerformance{},
			WithdrawalStats:   WithdrawalStats{ByReason: []WithdrawalReason{}},
		},
	}
	backend.branchID = "private-branch"
	var logEntries []string
	handler := NewHandler(backend, func(entry string) { logEntries = append(logEntries, entry) })
	request := httptest.NewRequest(http.MethodGet, "/api/reports/analytics?startDate=2026-04-01&endDate=2026-04-24&branchId=private-branch", nil)
	request.AddCookie(&http.Cookie{Name: "sessionId", Value: "session-1"})
	response := httptest.NewRecorder()

	handler.ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d; body: %s", response.Code, http.StatusOK, response.Body.String())
	}
	if response.Header().Get("Cache-Control") != "no-store" {
		t.Errorf("cache control = %q, want no-store", response.Header().Get("Cache-Control"))
	}
	var got Analytics
	if err := json.Unmarshal(response.Body.Bytes(), &got); err != nil {
		t.Fatalf("decode analytics response: %v", err)
	}
	if got.AverageOrderValue != 90 || len(got.ProductPerformance) != 1 || got.ProductPerformance[0].Product != "Producto 1" {
		t.Errorf("unexpected analytics response: %#v", got)
	}
	if backend.sessionID != "session-1" {
		t.Errorf("authorized session = %q, want session-1", backend.sessionID)
	}
	if backend.filters != (Filters{StartDate: "2026-04-01", EndDate: "2026-04-24", BranchID: "private-branch"}) {
		t.Errorf("filters = %#v", backend.filters)
	}
	if len(logEntries) != 1 {
		t.Fatalf("got %d performance log entries, want 1", len(logEntries))
	}
	var logEntry map[string]any
	if err := json.Unmarshal([]byte(logEntries[0]), &logEntry); err != nil {
		t.Fatalf("decode performance log: %v", err)
	}
	if logEntry["event"] != "reports.analytics.performance" || logEntry["statusCode"] != float64(http.StatusOK) {
		t.Errorf("unexpected performance log: %#v", logEntry)
	}
	if logEntry["queryBatchDurationMs"] != 12.5 || logEntry["salesCount"] != float64(0) || logEntry["saleItemsCount"] != float64(3) {
		t.Errorf("missing phase metrics/counts in log: %#v", logEntry)
	}
	if strings.Contains(logEntries[0], "private-branch") || strings.Contains(logEntries[0], "2026-04-01") {
		t.Errorf("performance log contains request filters: %s", logEntries[0])
	}
}

func TestAnalyticsHandlerEnforcesBranchScope(t *testing.T) {
	tests := []struct {
		name          string
		isAdmin       bool
		branchID      string
		requestedID   string
		wantStatus    int
		wantBranchID  string
		wantAnalytics bool
	}{
		{
			name:          "staff defaults to assigned branch",
			branchID:      "branch-1",
			wantStatus:    http.StatusOK,
			wantBranchID:  "branch-1",
			wantAnalytics: true,
		},
		{
			name:          "staff can request assigned branch",
			branchID:      "branch-1",
			requestedID:   "branch-1",
			wantStatus:    http.StatusOK,
			wantBranchID:  "branch-1",
			wantAnalytics: true,
		},
		{
			name:        "staff cannot request another branch",
			branchID:    "branch-1",
			requestedID: "branch-2",
			wantStatus:  http.StatusForbidden,
		},
		{
			name:       "staff without assigned branch is denied",
			wantStatus: http.StatusForbidden,
		},
		{
			name:          "admin can request another branch",
			isAdmin:       true,
			requestedID:   "branch-2",
			wantStatus:    http.StatusOK,
			wantBranchID:  "branch-2",
			wantAnalytics: true,
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			backend := &fakeBackend{
				authorizeStatus: StatusAllowed,
				branchID:        test.branchID,
				isAdmin:         test.isAdmin,
			}
			handler := NewHandler(backend, func(string) {})
			path := "/api/reports/analytics"
			if test.requestedID != "" {
				path += "?branchId=" + test.requestedID
			}
			request := httptest.NewRequest(http.MethodGet, path, nil)
			request.AddCookie(&http.Cookie{Name: "sessionId", Value: "session-1"})
			response := httptest.NewRecorder()

			handler.ServeHTTP(response, request)

			if response.Code != test.wantStatus {
				t.Errorf("status = %d, want %d; body: %s", response.Code, test.wantStatus, response.Body.String())
			}
			wantAnalyticsCalls := 0
			if test.wantAnalytics {
				wantAnalyticsCalls = 1
			}
			if backend.analyticsCalls != wantAnalyticsCalls {
				t.Errorf("analytics calls = %d, want %d", backend.analyticsCalls, wantAnalyticsCalls)
			}
			if test.wantAnalytics && backend.filters.BranchID != test.wantBranchID {
				t.Errorf("effective branch = %q, want %q", backend.filters.BranchID, test.wantBranchID)
			}
		})
	}
}

func TestAnalyticsHandlerRejectsUnauthorizedRequests(t *testing.T) {
	tests := []struct {
		name          string
		status        int
		wantStatus    int
		wantBodyText  string
		wantAnalytics bool
	}{
		{
			name:         "missing session",
			status:       StatusUnauthorized,
			wantStatus:   http.StatusUnauthorized,
			wantBodyText: "SESSION_EXPIRED",
		},
		{
			name:         "insufficient permission",
			status:       StatusForbidden,
			wantStatus:   http.StatusForbidden,
			wantBodyText: "reports:view",
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			backend := &fakeBackend{authorizeStatus: test.status}
			var logs []string
			handler := NewHandler(backend, func(entry string) { logs = append(logs, entry) })
			request := httptest.NewRequest(http.MethodGet, "/api/reports/analytics", nil)
			if test.status == StatusForbidden {
				request.AddCookie(&http.Cookie{Name: "sessionId", Value: "session-1"})
			}
			response := httptest.NewRecorder()

			handler.ServeHTTP(response, request)

			if response.Code != test.wantStatus || !strings.Contains(response.Body.String(), test.wantBodyText) {
				t.Errorf("response = %d %s, want status %d containing %q", response.Code, response.Body.String(), test.wantStatus, test.wantBodyText)
			}
			if backend.analyticsCalls != 0 {
				t.Errorf("analytics called %d times for rejected request", backend.analyticsCalls)
			}
			if len(logs) != 1 {
				t.Errorf("got %d log entries, want 1", len(logs))
			}
		})
	}
}

func TestAnalyticsHandlerReturnsGenericErrorWhenBackendFails(t *testing.T) {
	backend := &fakeBackend{
		authorizeStatus: StatusAllowed,
		branchID:        "branch-1",
		analyticsError:  errors.New("database failure"),
	}
	handler := NewHandler(backend, func(string) {})
	request := httptest.NewRequest(http.MethodGet, "/api/reports/analytics", nil)
	request.AddCookie(&http.Cookie{Name: "sessionId", Value: "session-1"})
	response := httptest.NewRecorder()

	handler.ServeHTTP(response, request)

	if response.Code != http.StatusInternalServerError || !strings.Contains(response.Body.String(), "Error al obtener analytics") {
		t.Errorf("unexpected error response: %d %s", response.Code, response.Body.String())
	}
	if strings.Contains(response.Body.String(), "database failure") {
		t.Error("database error details were exposed")
	}
}

func TestScheduledAnalyticsHandlerRequiresCronSecret(t *testing.T) {
	tests := []struct {
		name       string
		secret     string
		authority  string
		wantStatus int
	}{
		{name: "valid secret", secret: "cron-secret", authority: "Bearer cron-secret", wantStatus: http.StatusOK},
		{name: "invalid secret", secret: "cron-secret", authority: "Bearer wrong", wantStatus: http.StatusUnauthorized},
		{name: "missing server secret", authority: "Bearer cron-secret", wantStatus: http.StatusUnauthorized},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			backend := &fakeBackend{authorizeStatus: StatusUnauthorized}
			handler := NewScheduledHandler(backend, test.secret, func(string) {})
			request := httptest.NewRequest(http.MethodGet, "/api/reports/analytics/scheduled", nil)
			request.Header.Set("Authorization", test.authority)
			response := httptest.NewRecorder()

			handler.ServeHTTP(response, request)

			if response.Code != test.wantStatus {
				t.Errorf("status = %d, want %d", response.Code, test.wantStatus)
			}
			if test.wantStatus == http.StatusOK && backend.analyticsCalls != 1 {
				t.Errorf("analytics calls = %d, want 1", backend.analyticsCalls)
			}
			if test.wantStatus != http.StatusOK && backend.analyticsCalls != 0 {
				t.Errorf("analytics called for invalid cron secret")
			}
		})
	}
}
