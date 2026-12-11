package reportsanalytics

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"strings"
	"time"
)

func NewHandler(backend Backend, logInfo func(string)) http.Handler {
	return newHandler(backend, func(ctx context.Context, request *http.Request) (Authorization, error) {
		return backend.Authorize(ctx, sessionIDFromRequest(request))
	}, logInfo)
}

func NewScheduledHandler(backend Backend, expectedSecret string, logInfo func(string)) http.Handler {
	return newHandler(backend, func(_ context.Context, request *http.Request) (Authorization, error) {
		providedSecret := strings.TrimPrefix(request.Header.Get("Authorization"), "Bearer ")
		if expectedSecret == "" || len(providedSecret) != len(expectedSecret) ||
			subtle.ConstantTimeCompare([]byte(providedSecret), []byte(expectedSecret)) != 1 {
			return Authorization{Status: StatusUnauthorized}, nil
		}
		return Authorization{Status: StatusAllowed, IsAdmin: true}, nil
	}, logInfo)
}

func newHandler(
	backend Backend,
	authorize func(context.Context, *http.Request) (Authorization, error),
	logInfo func(string),
) http.Handler {
	if logInfo == nil {
		logInfo = func(message string) { fmt.Println(message) }
	}

	return http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		requestStartedAt := time.Now()
		statusCode := http.StatusInternalServerError
		var permissionCheckDurationMs float64
		permissionCheckCompleted := false
		var analyticsDurationMs float64
		analyticsCompleted := false
		var metrics *PerformanceMetrics

		defer func() {
			logEntry := map[string]any{
				"event":           "reports.analytics.performance",
				"statusCode":      statusCode,
				"totalDurationMs": roundedMilliseconds(time.Since(requestStartedAt)),
			}
			if permissionCheckCompleted {
				logEntry["permissionCheckDurationMs"] = permissionCheckDurationMs
			}
			if analyticsCompleted {
				logEntry["analyticsDurationMs"] = analyticsDurationMs
			}
			if metrics != nil {
				logEntry["queryBatchDurationMs"] = metrics.QueryBatchDurationMs
				logEntry["pricingLookupDurationMs"] = metrics.PricingLookupDurationMs
				logEntry["aggregationDurationMs"] = metrics.AggregationDurationMs
				logEntry["salesCount"] = metrics.SalesCount
				logEntry["saleItemsCount"] = metrics.SaleItemsCount
			}
			if payload, err := json.Marshal(logEntry); err == nil {
				logInfo(string(payload))
			}
		}()

		writer.Header().Set("Content-Type", "application/json; charset=utf-8")
		writer.Header().Set("Cache-Control", "no-store")
		if request.Method != http.MethodGet {
			writer.Header().Set("Allow", http.MethodGet)
			statusCode = http.StatusMethodNotAllowed
			writeJSON(writer, statusCode, map[string]string{"error": "Method not allowed"})
			return
		}

		permissionStartedAt := time.Now()
		authorization, err := authorize(request.Context(), request)
		permissionCheckDurationMs = roundedMilliseconds(time.Since(permissionStartedAt))
		permissionCheckCompleted = true
		if err != nil {
			writeAnalyticsError(writer, &statusCode)
			return
		}
		if authorization.Status == StatusUnauthorized {
			statusCode = http.StatusUnauthorized
			writeJSON(writer, statusCode, map[string]string{
				"error":   "Sesión expirada o inválida",
				"code":    "SESSION_EXPIRED",
				"message": "Tu sesión ha expirado. Por favor, inicia sesión nuevamente.",
			})
			return
		}
		if authorization.Status == StatusForbidden {
			statusCode = http.StatusForbidden
			writeJSON(writer, statusCode, map[string]string{
				"error":    "No tienes permiso para realizar esta acción",
				"required": "reports:view",
			})
			return
		}
		if authorization.Status != StatusAllowed {
			writeAnalyticsError(writer, &statusCode)
			return
		}

		searchParams := request.URL.Query()
		filters := Filters{
			StartDate: searchParams.Get("startDate"),
			EndDate:   searchParams.Get("endDate"),
			BranchID:  searchParams.Get("branchId"),
		}
		if !authorization.IsAdmin {
			if authorization.BranchID == "" || authorization.BranchID == "none" {
				statusCode = http.StatusForbidden
				writeJSON(writer, statusCode, map[string]string{"error": "No tienes una sucursal asignada"})
				return
			}
			if filters.BranchID != "" && filters.BranchID != authorization.BranchID {
				statusCode = http.StatusForbidden
				writeJSON(writer, statusCode, map[string]string{"error": "No tienes acceso a la sucursal seleccionada"})
				return
			}
			filters.BranchID = authorization.BranchID
		}
		metrics = &PerformanceMetrics{}
		analyticsStartedAt := time.Now()
		analytics, err := backend.GetAnalytics(request.Context(), filters, metrics)
		analyticsDurationMs = roundedMilliseconds(time.Since(analyticsStartedAt))
		analyticsCompleted = true
		if err != nil {
			writeAnalyticsError(writer, &statusCode)
			return
		}

		statusCode = http.StatusOK
		writeJSON(writer, statusCode, analytics)
	})
}

func sessionIDFromRequest(request *http.Request) string {
	if authorization := request.Header.Get("Authorization"); authorization != "" {
		if sessionID := strings.Replace(authorization, "Bearer ", "", 1); sessionID != "" {
			return sessionID
		}
	}
	cookie, err := request.Cookie("sessionId")
	if err != nil {
		return ""
	}
	return cookie.Value
}

func writeAnalyticsError(writer http.ResponseWriter, statusCode *int) {
	*statusCode = http.StatusInternalServerError
	writeJSON(writer, *statusCode, map[string]string{"error": "Error al obtener analytics"})
}

func writeJSON(writer http.ResponseWriter, status int, value any) {
	payload, err := json.Marshal(value)
	if err != nil {
		writer.WriteHeader(http.StatusInternalServerError)
		return
	}
	writer.WriteHeader(status)
	_, _ = writer.Write(payload)
}

func roundedMilliseconds(duration time.Duration) float64 {
	return math.Round(float64(duration.Microseconds())/1000*100) / 100
}
