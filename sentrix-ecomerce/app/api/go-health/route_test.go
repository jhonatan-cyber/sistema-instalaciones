package route

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestGETReturnsGoHealthResponse(t *testing.T) {
	response := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/api/go-health", nil)

	GET(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("expected status %d, got %d", http.StatusOK, response.Code)
	}
	if response.Header().Get("Content-Type") != "application/json; charset=utf-8" {
		t.Fatalf("unexpected content type: %s", response.Header().Get("Content-Type"))
	}
	if response.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("unexpected cache control: %s", response.Header().Get("Cache-Control"))
	}
	if response.Body.String() != `{"status":"ok","runtime":"go"}` {
		t.Fatalf("unexpected response body: %s", response.Body.String())
	}
}
