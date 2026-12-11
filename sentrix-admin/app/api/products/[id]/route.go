package products

import (
	"net/http"

	productapi "somme-admin/internal/products"
)

var handler = productapi.NewHandler(productapi.NewPostgresBackend(nil), productapi.ProductEndpoint)

func GET(writer http.ResponseWriter, request *http.Request) {
	handler.ServeHTTP(writer, request)
}

func PATCH(writer http.ResponseWriter, request *http.Request) {
	handler.ServeHTTP(writer, request)
}

func DELETE(writer http.ResponseWriter, request *http.Request) {
	handler.ServeHTTP(writer, request)
}
