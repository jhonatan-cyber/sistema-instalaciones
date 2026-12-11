package history

import (
	"net/http"

	productapi "somme-admin/internal/products"
)

var handler = productapi.NewHandler(productapi.NewPostgresBackend(nil), productapi.ProductHistoryEndpoint)

func GET(writer http.ResponseWriter, request *http.Request) {
	handler.ServeHTTP(writer, request)
}
