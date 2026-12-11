package products

import (
	"net/http"

	productapi "somme-admin/internal/products"
)

var handler = productapi.NewHandler(productapi.NewPostgresBackend(nil), productapi.ProductsEndpoint)

func GET(writer http.ResponseWriter, request *http.Request) {
	handler.ServeHTTP(writer, request)
}

func POST(writer http.ResponseWriter, request *http.Request) {
	handler.ServeHTTP(writer, request)
}
