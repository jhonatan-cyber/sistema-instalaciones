package stats

import (
	"net/http"

	productapi "somme-admin/internal/products"
)

var handler = productapi.NewHandler(productapi.NewPostgresBackend(nil), productapi.ProductStatsEndpoint)

func GET(writer http.ResponseWriter, request *http.Request) {
	handler.ServeHTTP(writer, request)
}
