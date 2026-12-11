package route

import (
	"net/http"

	"somme-admin/internal/reportsanalytics"
)

func GET(writer http.ResponseWriter, request *http.Request) {
	backend := reportsanalytics.NewPostgresBackend(nil)
	reportsanalytics.NewHandler(backend, nil).ServeHTTP(writer, request)
}
