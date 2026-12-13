package products

import (
	"errors"
	"math"
	"strings"
	"time"
)

type productInput struct {
	Code, Name, CategoryID, Unit                    string
	SN, ParentID, SupplierID, BrandID, Brand, Model string
	Description, Photo                              string
	Photos                                          []string
	PurchasePrice, SalePrice                        float64
	Stock, MinimumStock                             int
	Active                                          bool
	NextArrivalDate                                 *time.Time
}

type normalizedImages struct {
	primary string
	all     []string
}

func normalizePhotos(photo string, photos []string) normalizedImages {
	clean := make([]string, 0, len(photos)+1)
	seen := make(map[string]struct{})
	for _, value := range photos {
		value = strings.TrimSpace(value)
		if value == "" {
			continue
		}
		if _, ok := seen[value]; !ok {
			clean = append(clean, value)
			seen[value] = struct{}{}
		}
	}
	primary := strings.TrimSpace(photo)
	if primary == "" && len(clean) > 0 {
		primary = clean[0]
	}
	if primary != "" {
		if _, ok := seen[primary]; !ok {
			clean = append([]string{primary}, clean...)
		}
	}
	return normalizedImages{primary: primary, all: clean}
}

func parseProductInput(input map[string]any, creating bool) (productInput, error) {
	result := productInput{
		Code: stringValue(input["code"]), Name: strings.TrimSpace(stringValue(input["name"])),
		CategoryID: stringValue(input["categoryId"]), Unit: stringValue(input["unit"]),
		SN: stringValue(input["sn"]), ParentID: stringValue(input["parentId"]),
		SupplierID: stringValue(input["supplierId"]), BrandID: stringValue(input["brandId"]),
		Brand: stringValue(input["brand"]), Model: stringValue(input["model"]),
		Description: stringValue(input["description"]), Photo: stringValue(input["photo"]),
		Active: true,
	}
	if rawPhotos, ok := input["photos"].([]any); ok {
		for _, photo := range rawPhotos {
			if value, ok := photo.(string); ok && strings.TrimSpace(value) != "" {
				result.Photos = append(result.Photos, value)
			}
		}
	}
	if value, ok := input["active"].(bool); ok {
		result.Active = value
	}
	if value, ok := input["purchasePrice"]; ok {
		result.PurchasePrice, _ = number(value)
	}
	if value, ok := input["salePrice"]; ok {
		result.SalePrice, _ = number(value)
	}
	if value, ok := input["stock"]; ok {
		parsed, valid := number(value)
		if !valid || parsed != math.Trunc(parsed) {
			return productInput{}, &APIError{Status: 400, Message: "El stock debe ser un número entero"}
		}
		result.Stock = int(parsed)
	}
	if value, ok := input["minimumStock"]; ok {
		parsed, valid := number(value)
		if !valid || parsed != math.Trunc(parsed) {
			return productInput{}, &APIError{Status: 400, Message: "El stock mínimo debe ser un número entero"}
		}
		result.MinimumStock = int(parsed)
	}
	if result.Unit == "" {
		result.Unit = "unidad"
	}
	if value, ok := input["nextArrivalDate"]; ok && value != nil && value != "" {
		date, err := parseDate(value)
		if err != nil {
			return productInput{}, &APIError{Status: 400, Message: "Fecha de llegada inválida"}
		}
		result.NextArrivalDate = &date
	}
	if creating {
		if len(result.Name) < 3 {
			return productInput{}, &APIError{Status: 400, Message: "El nombre debe tener al menos 3 caracteres"}
		}
		if result.CategoryID == "" {
			return productInput{}, &APIError{Status: 400, Message: "Debe seleccionar una categoría"}
		}
		if _, ok := input["salePrice"]; !ok || result.SalePrice <= 0 {
			return productInput{}, &APIError{Status: 400, Message: "El precio de venta debe ser positivo"}
		}
	}
	if result.PurchasePrice < 0 || result.SalePrice > 9999999999.99 || result.PurchasePrice > 9999999999.99 {
		return productInput{}, &APIError{Status: 400, Message: "El precio de producto es inválido"}
	}
	if result.Stock < 0 || result.MinimumStock < 0 {
		return productInput{}, &APIError{Status: 400, Message: "El stock no puede ser negativo"}
	}
	return result, nil
}

func validateUpdateInput(input map[string]any) error {
	for _, field := range []string{"purchasePrice", "salePrice"} {
		if value, exists := input[field]; exists {
			numeric, ok := number(value)
			if !ok || numeric < 0 || numeric > 9999999999.99 || (field == "salePrice" && numeric <= 0) {
				return &APIError{Status: 400, Message: "El precio de producto es inválido"}
			}
		}
	}
	for _, field := range []string{"stock", "minimumStock"} {
		if value, exists := input[field]; exists {
			numeric, ok := number(value)
			if !ok || numeric < 0 || numeric != math.Trunc(numeric) || numeric > math.MaxInt32 {
				return &APIError{Status: 400, Message: "El stock debe ser un número entero no negativo"}
			}
		}
	}
	if name, ok := input["name"]; ok && len(strings.TrimSpace(stringValue(name))) < 3 {
		return &APIError{Status: 400, Message: "El nombre debe tener al menos 3 caracteres"}
	}
	if categoryID, ok := input["categoryId"]; ok && stringValue(categoryID) == "" {
		return &APIError{Status: 400, Message: "Debe seleccionar una categoría"}
	}
	if value, ok := input["nextArrivalDate"]; ok && value != nil && value != "" {
		if _, err := parseDate(value); err != nil {
			return &APIError{Status: 400, Message: "Fecha de llegada inválida"}
		}
	}
	return nil
}

func mergeProductInput(current productRow, input map[string]any) (productInput, error) {
	result := productInput{
		Code: current.Code, Name: current.Name, CategoryID: current.CategoryID, Unit: current.Unit,
		SN: valueOrEmpty(current.SN), ParentID: valueOrEmpty(current.ParentID),
		SupplierID: valueOrEmpty(current.SupplierID), BrandID: valueOrEmpty(current.BrandID),
		Brand: valueOrEmpty(current.BrandText), Model: valueOrEmpty(current.Model),
		Description: valueOrEmpty(current.Description), Photo: valueOrEmpty(current.Photo),
		Photos: current.Photos, PurchasePrice: current.PurchasePrice, SalePrice: current.SalePrice,
		Stock: current.Stock, MinimumStock: current.MinimumStock, Active: current.Active,
		NextArrivalDate: current.NextArrivalDate,
	}
	setString := func(field string, target *string) {
		if value, ok := input[field]; ok {
			*target = stringValue(value)
		}
	}
	setString("code", &result.Code)
	setString("name", &result.Name)
	setString("categoryId", &result.CategoryID)
	setString("unit", &result.Unit)
	setString("sn", &result.SN)
	setString("parentId", &result.ParentID)
	setString("supplierId", &result.SupplierID)
	setString("brandId", &result.BrandID)
	setString("brand", &result.Brand)
	setString("model", &result.Model)
	setString("description", &result.Description)
	setString("photo", &result.Photo)
	if value, ok := input["purchasePrice"]; ok {
		result.PurchasePrice, _ = number(value)
	}
	if value, ok := input["salePrice"]; ok {
		result.SalePrice, _ = number(value)
	}
	if value, ok := input["minimumStock"]; ok {
		numeric, _ := number(value)
		result.MinimumStock = int(numeric)
	}
	if value, ok := input["active"].(bool); ok {
		result.Active = value
	}
	if value, ok := input["photos"].([]any); ok {
		result.Photos = nil
		for _, photo := range value {
			if text, ok := photo.(string); ok {
				result.Photos = append(result.Photos, text)
			}
		}
	}
	if value, exists := input["nextArrivalDate"]; exists {
		result.NextArrivalDate = nil
		if value != nil && value != "" {
			date, err := parseDate(value)
			if err != nil {
				return productInput{}, &APIError{Status: 400, Message: "Fecha de llegada inválida"}
			}
			result.NextArrivalDate = &date
		}
	}
	return result, nil
}

func parseDate(value any) (time.Time, error) {
	if date, ok := value.(time.Time); ok {
		return date, nil
	}
	text, ok := value.(string)
	if !ok {
		return time.Time{}, errors.New("invalid date")
	}
	for _, layout := range []string{time.RFC3339Nano, "2006-01-02", "2006-01-02T15:04:05.000Z07:00"} {
		if date, err := time.Parse(layout, text); err == nil {
			return date, nil
		}
	}
	return time.Time{}, errors.New("invalid date")
}

func stringValue(value any) string {
	if value == nil {
		return ""
	}
	text, _ := value.(string)
	return text
}

func nullable(value string) any {
	if value == "" {
		return nil
	}
	return value
}
