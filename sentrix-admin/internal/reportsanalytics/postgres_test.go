package reportsanalytics

import (
	"net/url"
	"reflect"
	"testing"
	"time"
)

func TestParseDateBoundsUsesBoliviaDayBoundaries(t *testing.T) {
	bounds, err := parseDateBounds(Filters{StartDate: "2026-04-01", EndDate: "2026-04-24"})
	if err != nil {
		t.Fatalf("parseDateBounds returned error: %v", err)
	}
	wantStart := time.Date(2026, time.April, 1, 4, 0, 0, 0, time.UTC)
	wantEnd := time.Date(2026, time.April, 25, 3, 59, 59, 999000000, time.UTC)
	if !bounds.start.Equal(wantStart) || !bounds.end.Equal(wantEnd) {
		t.Errorf("bounds = [%s, %s], want [%s, %s]", bounds.start, bounds.end, wantStart, wantEnd)
	}
}

func TestParseDateBoundsOmitsIncompleteDateFilters(t *testing.T) {
	tests := []Filters{
		{},
		{StartDate: "2026-04-01"},
		{EndDate: "2026-04-24"},
	}
	for _, filters := range tests {
		bounds, err := parseDateBounds(filters)
		if err != nil || bounds != nil {
			t.Errorf("parseDateBounds(%#v) = (%#v, %v), want (nil, nil)", filters, bounds, err)
		}
	}
}

func TestParseDateBoundsRejectsMalformedDates(t *testing.T) {
	_, err := parseDateBounds(Filters{StartDate: "not-a-date", EndDate: "2026-04-24"})
	if err == nil {
		t.Fatal("expected invalid start date to be rejected")
	}
}

func TestSalesFilterClausesUseBusinessDateAndParameters(t *testing.T) {
	bounds := &dateRange{
		start: time.Date(2026, time.April, 1, 4, 0, 0, 0, time.UTC),
		end:   time.Date(2026, time.April, 25, 3, 59, 59, 999000000, time.UTC),
	}
	conditions, args := salesFilterClauses(Filters{BranchID: "x' OR TRUE --"}, bounds)

	if !reflect.DeepEqual(conditions, []string{`s."date" >= $1 AND s."date" <= $2`, `s."branchId" = $3`}) {
		t.Errorf("conditions = %#v", conditions)
	}
	if len(args) != 3 || args[2] != "x' OR TRUE --" {
		t.Errorf("user filter was not retained as a query parameter: %#v", args)
	}
}

func TestPostgresDriverURLRemovesPrismaOnlyParameters(t *testing.T) {
	dsn, err := postgresDriverURL("postgresql://user:password@localhost:5432/somme?schema=public&connection_limit=5&pool_timeout=10&sslmode=require")
	if err != nil {
		t.Fatalf("postgresDriverURL returned error: %v", err)
	}
	if dsn == "" {
		t.Fatal("postgresDriverURL returned an empty URL")
	}
	parsed, err := url.Parse(dsn)
	if err != nil {
		t.Fatalf("parse returned URL: %v", err)
	}
	query := parsed.Query()
	for _, parameter := range []string{"schema", "connection_limit", "pool_timeout"} {
		if query.Has(parameter) {
			t.Errorf("Prisma-only parameter %q was not removed", parameter)
		}
	}
	if query.Get("sslmode") != "require" {
		t.Errorf("sslmode = %q, want require", query.Get("sslmode"))
	}
}

func TestHasReportsViewPermission(t *testing.T) {
	tests := []struct {
		name        string
		role        string
		permissions []string
		want        bool
	}{
		{name: "admin role", role: "Admin", want: true},
		{name: "administrator role", role: " ADMINISTRADOR ", want: true},
		{name: "explicit permission", role: "analista", permissions: []string{"sales:view", "reports:view"}, want: true},
		{name: "other permission", role: "analista", permissions: []string{"sales:view"}, want: false},
		{name: "missing role", permissions: []string{"reports:edit"}, want: false},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			if got := hasReportsViewPermission(test.role, test.permissions); got != test.want {
				t.Errorf("hasReportsViewPermission() = %t, want %t", got, test.want)
			}
		})
	}
}

func TestUniqueIDsRemovesEmptyAndDuplicateValues(t *testing.T) {
	got := uniqueIDs([]string{"product-2", "", "product-1", "product-2"})
	want := []string{"product-1", "product-2"}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("uniqueIDs() = %#v, want %#v", got, want)
	}
}
