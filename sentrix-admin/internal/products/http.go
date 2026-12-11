package products

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"
)

type Endpoint int

const (
	ProductsEndpoint Endpoint = iota
	ProductEndpoint
	ProductStatsEndpoint
	ProductHistoryEndpoint
)

func NewHandler(backend Backend, endpoint Endpoint) http.Handler {
	return http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		writer.Header().Set("Content-Type", "application/json; charset=utf-8")
		writer.Header().Set("Cache-Control", "no-store")

		allowedMethods := map[Endpoint][]string{
			ProductsEndpoint:       {http.MethodGet, http.MethodPost},
			ProductEndpoint:        {http.MethodGet, http.MethodPatch, http.MethodDelete},
			ProductStatsEndpoint:   {http.MethodGet},
			ProductHistoryEndpoint: {http.MethodGet},
		}
		if !methodAllowed(request.Method, allowedMethods[endpoint]) {
			writer.Header().Set("Allow", strings.Join(allowedMethods[endpoint], ", "))
			writeJSON(writer, http.StatusMethodNotAllowed, map[string]string{"error": "Method not allowed"})
			return
		}

		switch endpoint {
		case ProductsEndpoint:
			if request.Method == http.MethodGet {
				handleList(writer, request, backend)
				return
			}
			handleCreate(writer, request, backend)
		case ProductEndpoint:
			handleProduct(writer, request, backend)
		case ProductStatsEndpoint:
			handleStats(writer, request, backend)
		case ProductHistoryEndpoint:
			handleHistory(writer, request, backend)
		default:
			writeJSON(writer, http.StatusNotFound, map[string]string{"error": "Not found"})
		}
	})
}

func handleList(writer http.ResponseWriter, request *http.Request, backend Backend) {
	authorization, ok := authorizeProductRead(writer, request, backend)
	if !ok {
		return
	}
	filters := filtersFromRequest(request)
	if authorization.RestrictToAssignedBranch {
		if authorization.BranchID == "" || authorization.BranchID == "none" {
			writeJSON(writer, http.StatusForbidden, map[string]string{"error": "No tienes una sucursal asignada"})
			return
		}
		filters.BranchID = authorization.BranchID
	}

	result, err := backend.List(request.Context(), filters)
	if err != nil {
		writeProductsError(writer, err, "Failed to fetch products")
		return
	}
	if !authorization.CanViewCost {
		data, _ := result["data"].([]map[string]any)
		for _, product := range data {
			stripProductCosts(product)
		}
	}
	writeJSON(writer, http.StatusOK, result)
}

func handleCreate(writer http.ResponseWriter, request *http.Request, backend Backend) {
	authorization, ok := authorizeAny(writer, request, backend, [][2]string{{"inventory", "create"}, {"products", "create"}})
	if !ok {
		return
	}
	input, err := decodeObject(request)
	if err != nil {
		writeJSON(writer, http.StatusBadRequest, map[string]string{"error": "Datos de producto inválidos"})
		return
	}
	input["createdByUserId"] = authorization.UserID
	product, err := backend.Create(request.Context(), authorization.UserID, input)
	if err != nil {
		writeProductsError(writer, err, "Failed to create product")
		return
	}
	writeJSON(writer, http.StatusCreated, product)
}

func handleProduct(writer http.ResponseWriter, request *http.Request, backend Backend) {
	id := productIDFromPath(request, false)
	if id == "" {
		writeJSON(writer, http.StatusBadRequest, map[string]string{"error": "Product id is required"})
		return
	}
	switch request.Method {
	case http.MethodGet:
		authorization, ok := authorizeProductRead(writer, request, backend)
		if !ok {
			return
		}
		branchID := ""
		if authorization.RestrictToAssignedBranch {
			if authorization.BranchID == "" || authorization.BranchID == "none" {
				writeJSON(writer, http.StatusForbidden, map[string]string{"error": "No tienes una sucursal asignada"})
				return
			}
			branchID = authorization.BranchID
		}
		product, found, err := backend.Get(request.Context(), id, branchID)
		if err != nil {
			writeProductsError(writer, err, "Failed to fetch product")
			return
		}
		if !found {
			writeJSON(writer, http.StatusNotFound, map[string]string{"error": "Product not found"})
			return
		}
		if !authorization.CanViewCost {
			stripProductCosts(product)
		}
		writeJSON(writer, http.StatusOK, product)
	case http.MethodPatch:
		authorization, ok := authorizeAny(writer, request, backend, [][2]string{{"products", "edit"}})
		if !ok {
			return
		}
		input, err := decodeObject(request)
		if err != nil {
			writeJSON(writer, http.StatusBadRequest, map[string]string{"error": "Datos de producto inválidos"})
			return
		}
		product, err := backend.Update(request.Context(), id, authorization.UserID, input)
		if err != nil {
			writeProductsError(writer, err, "Failed to update product")
			return
		}
		writeJSON(writer, http.StatusOK, product)
	case http.MethodDelete:
		if _, ok := authorizeAny(writer, request, backend, [][2]string{{"products", "delete"}}); !ok {
			return
		}
		result, err := backend.Delete(request.Context(), id)
		if err != nil {
			writeProductsError(writer, err, "Failed to delete product")
			return
		}
		writeJSON(writer, http.StatusOK, result)
	}
}

func handleStats(writer http.ResponseWriter, request *http.Request, backend Backend) {
	if _, ok := authorizeAny(writer, request, backend, [][2]string{{"inventory", "view"}}); !ok {
		return
	}
	result, err := backend.Stats(request.Context(), filtersFromRequest(request))
	if err != nil {
		writeProductsError(writer, err, "Failed to fetch product stats")
		return
	}
	writeJSON(writer, http.StatusOK, result)
}

func handleHistory(writer http.ResponseWriter, request *http.Request, backend Backend) {
	if _, ok := authorizeAny(writer, request, backend, [][2]string{{"inventory", "view"}}); !ok {
		return
	}
	id := productIDFromPath(request, true)
	if id == "" {
		writeJSON(writer, http.StatusBadRequest, map[string]string{"error": "Product id is required"})
		return
	}
	history, found, err := backend.History(request.Context(), id, historyLimit(request))
	if err != nil {
		writeJSON(writer, http.StatusInternalServerError, map[string]any{"error": "Failed to fetch product history", "details": err.Error()})
		return
	}
	if !found {
		writeJSON(writer, http.StatusNotFound, map[string]string{"error": "Product not found"})
		return
	}
	writeJSON(writer, http.StatusOK, map[string]any{"data": history})
}

func historyLimit(request *http.Request) int {
	limit, err := strconv.Atoi(request.URL.Query().Get("limit"))
	if err != nil || limit < 1 {
		return 80
	}
	if limit > 500 {
		return 500
	}
	return limit
}

func authorizeProductRead(writer http.ResponseWriter, request *http.Request, backend Backend) (Authorization, bool) {
	return authorizeAny(writer, request, backend, [][2]string{{"inventory", "view"}, {"products", "view"}, {"sales", "view"}})
}

func authorizeAny(writer http.ResponseWriter, request *http.Request, backend Backend, permissions [][2]string) (Authorization, bool) {
	sessionID := sessionIDFromRequest(request)
	var last Authorization
	for index, permission := range permissions {
		authorization, err := backend.Authorize(request.Context(), sessionID, permission[0], permission[1])
		if err != nil {
			writeJSON(writer, http.StatusInternalServerError, map[string]string{"error": "No se pudo validar la sesión"})
			return Authorization{}, false
		}
		last = authorization
		if authorization.Status == StatusAllowed {
			if permission == [2]string{"sales", "view"} {
				authorization.RestrictToAssignedBranch = true
			}
			return authorization, true
		}
		if authorization.Status == StatusUnauthorized || index == len(permissions)-1 {
			break
		}
	}
	if last.Status == StatusUnauthorized {
		writeJSON(writer, http.StatusUnauthorized, map[string]string{
			"error": "Sesión expirada o inválida", "code": "SESSION_EXPIRED",
			"message": "Tu sesión ha expirado. Por favor, inicia sesión nuevamente.",
		})
	} else {
		required := ""
		if len(permissions) == 1 {
			required = permissions[0][0] + ":" + permissions[0][1]
		}
		body := map[string]string{"error": "No tienes permiso para realizar esta acción"}
		if required != "" {
			body["required"] = required
		}
		writeJSON(writer, http.StatusForbidden, body)
	}
	return Authorization{}, false
}

func filtersFromRequest(request *http.Request) Filters {
	query := request.URL.Query()
	page, err := strconv.Atoi(query.Get("page"))
	if err != nil || page < 1 {
		page = 1
	}
	limit, err := strconv.Atoi(query.Get("limit"))
	if err != nil || limit < 1 {
		limit = 50
	}
	if limit > 500 {
		limit = 500
	}
	return Filters{
		Search: query.Get("search"), CategoryID: query.Get("categoryId"),
		SubcategoryID: query.Get("subcategoryId"), SupplierID: query.Get("supplierId"),
		BrandID: query.Get("brandId"), BranchID: query.Get("branchId"),
		LowStock: query.Get("lowStock") == "true", Page: page, Limit: limit,
		Grouped: query.Get("grouped") != "false",
	}
}

func sessionIDFromRequest(request *http.Request) string {
	if authorization := request.Header.Get("Authorization"); authorization != "" {
		if token := strings.TrimSpace(strings.TrimPrefix(authorization, "Bearer ")); token != authorization {
			return token
		}
		return authorization
	}
	cookie, err := request.Cookie("sessionId")
	if err != nil {
		return ""
	}
	return cookie.Value
}

func productIDFromPath(request *http.Request, history bool) string {
	if id := request.PathValue("id"); id != "" {
		return id
	}
	parts := strings.Split(strings.Trim(request.URL.Path, "/"), "/")
	index := len(parts) - 1
	if history {
		index--
	}
	if index < 0 {
		return ""
	}
	return parts[index]
}

func decodeObject(request *http.Request) (map[string]any, error) {
	defer request.Body.Close()
	var input map[string]any
	if err := json.NewDecoder(request.Body).Decode(&input); err != nil {
		return nil, err
	}
	if input == nil {
		return nil, errors.New("JSON object required")
	}
	return input, nil
}

func stripProductCosts(product map[string]any) {
	delete(product, "purchasePrice")
	delete(product, "installerPrice")
	delete(product, "customerPrice")
	if branches, ok := product["branchProducts"].([]map[string]any); ok {
		for _, branch := range branches {
			stripProductCosts(branch)
		}
	}
}

func writeProductsError(writer http.ResponseWriter, err error, fallback string) {
	var apiError *APIError
	if errors.As(err, &apiError) {
		writeJSON(writer, apiError.Status, map[string]string{"error": apiError.Message})
		return
	}
	writeJSON(writer, http.StatusInternalServerError, map[string]string{"error": fallback})
}

func methodAllowed(method string, allowed []string) bool {
	for _, candidate := range allowed {
		if method == candidate {
			return true
		}
	}
	return false
}

func writeJSON(writer http.ResponseWriter, status int, value any) {
	writer.WriteHeader(status)
	_ = json.NewEncoder(writer).Encode(value)
}
