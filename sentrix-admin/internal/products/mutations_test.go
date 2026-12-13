package products

import (
	"errors"
	"testing"
)

func TestParseProductInputValidatesAndNormalizesCreateFields(t *testing.T) {
	parsed, err := parseProductInput(map[string]any{
		"code":          "CAM-1",
		"name":          "  Cámara HD  ",
		"categoryId":    "category-1",
		"salePrice":     125.5,
		"purchasePrice": 80,
		"stock":         3.0,
		"minimumStock":  1.0,
		"photos":        []any{" front.jpg ", "", "back.jpg"},
	}, true)
	if err != nil {
		t.Fatalf("parseProductInput() error = %v", err)
	}
	if parsed.Name != "Cámara HD" || parsed.Unit != "unidad" || !parsed.Active {
		t.Fatalf("unexpected normalized fields: %+v", parsed)
	}
	if parsed.Stock != 3 || parsed.MinimumStock != 1 || parsed.SalePrice != 125.5 {
		t.Fatalf("unexpected numeric fields: %+v", parsed)
	}
	if len(parsed.Photos) != 2 || parsed.Photos[0] != " front.jpg " {
		t.Fatalf("unexpected photos: %#v", parsed.Photos)
	}
}

func TestParseProductInputRejectsInvalidCreateValues(t *testing.T) {
	tests := []struct {
		name  string
		input map[string]any
	}{
		{
			name: "short product name",
			input: map[string]any{
				"name": "TV", "categoryId": "category-1", "salePrice": 100,
			},
		},
		{
			name:  "missing category",
			input: map[string]any{"name": "Camera", "salePrice": 100},
		},
		{
			name: "fractional stock",
			input: map[string]any{
				"name": "Camera", "categoryId": "category-1", "salePrice": 100, "stock": 1.5,
			},
		},
		{
			name: "negative minimum stock",
			input: map[string]any{
				"name": "Camera", "categoryId": "category-1", "salePrice": 100, "minimumStock": -1,
			},
		},
		{
			name: "invalid arrival date",
			input: map[string]any{
				"name": "Camera", "categoryId": "category-1", "salePrice": 100, "nextArrivalDate": "not-a-date",
			},
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			_, err := parseProductInput(test.input, true)
			var apiError *APIError
			if !errors.As(err, &apiError) || apiError.Status != 400 {
				t.Fatalf("expected APIError status 400, got %v", err)
			}
		})
	}
}

func TestValidateUpdateInputRejectsInvalidFields(t *testing.T) {
	tests := []struct {
		name  string
		input map[string]any
	}{
		{name: "negative price", input: map[string]any{"purchasePrice": -1.0}},
		{name: "zero sale price", input: map[string]any{"salePrice": 0.0}},
		{name: "fractional stock", input: map[string]any{"stock": 1.5}},
		{name: "empty name", input: map[string]any{"name": "  "}},
		{name: "empty category", input: map[string]any{"categoryId": ""}},
		{name: "invalid date", input: map[string]any{"nextArrivalDate": "tomorrow"}},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			err := validateUpdateInput(test.input)
			var apiError *APIError
			if !errors.As(err, &apiError) || apiError.Status != 400 {
				t.Fatalf("expected APIError status 400, got %v", err)
			}
		})
	}
}

func TestNormalizePhotosKeepsPrimaryFirstAndRemovesDuplicates(t *testing.T) {
	got := normalizePhotos(" primary.jpg ", []string{"front.jpg", "front.jpg", "", "primary.jpg"})
	if got.primary != "primary.jpg" {
		t.Fatalf("primary = %q, want primary.jpg", got.primary)
	}
	want := []string{"front.jpg", "primary.jpg"}
	if len(got.all) != len(want) {
		t.Fatalf("photos = %#v, want %#v", got.all, want)
	}
	for index := range want {
		if got.all[index] != want[index] {
			t.Fatalf("photos = %#v, want %#v", got.all, want)
		}
	}
}
