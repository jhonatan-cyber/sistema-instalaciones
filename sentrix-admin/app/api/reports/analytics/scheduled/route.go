package route

import (
	"net/http"
	"os"

	"somme-admin/internal/reportsanalytics"
)

func GET(writer http.ResponseWriter, request *http.Request) {
	backend := reportsanalytics.NewPostgresBackend(nil)
	reportsanalytics.NewScheduledHandler(backend, os.Getenv("CRON_SECRET"), nil).ServeHTTP(writer, request)
}
