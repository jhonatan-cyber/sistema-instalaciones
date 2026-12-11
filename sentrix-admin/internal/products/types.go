package products

import "context"

const (
	StatusUnauthorized = 401
	StatusForbidden    = 403
	StatusAllowed      = 200
)

type Authorization struct {
	Status                   int
	UserID                   string
	RoleName                 string
	BranchID                 string
	RestrictToAssignedBranch bool
	CanViewCost              bool
}

type Filters struct {
	ProductID               string
	CatalogProductID        string
	Search                  string
	CategoryID              string
	SubcategoryID           string
	SupplierID              string
	BrandID                 string
	BranchID                string
	LowStock                bool
	Page                    int
	Limit                   int
	Grouped                 bool
	ActiveOnly              bool
	CustomerPriceMultiplier float64
}

type Backend interface {
	Authorize(ctx context.Context, sessionID, resource, action string) (Authorization, error)
	List(ctx context.Context, filters Filters) (map[string]any, error)
	Get(ctx context.Context, id, branchID string) (map[string]any, bool, error)
	Create(ctx context.Context, userID string, input map[string]any) (map[string]any, error)
	Update(ctx context.Context, id, userID string, input map[string]any) (map[string]any, error)
	Delete(ctx context.Context, id string) (map[string]any, error)
	Stats(ctx context.Context, filters Filters) (map[string]any, error)
	History(ctx context.Context, id string, limit int) ([]map[string]any, bool, error)
}

type APIError struct {
	Status  int
	Message string
}

func (err *APIError) Error() string { return err.Message }
