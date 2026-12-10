import { apiRequest } from "./api-client"
import type {
  MobileCategoryDeleteResult,
  MobileCategoryInput,
  MobileCategoryListResponse,
  MobileCategorySummary,
  MobileProduct,
  MobileProductDeleteResult,
  MobileProductFeaturesResponse,
  MobileProductFormOptions,
  MobileProductImageSuggestionsResponse,
  MobileProductInput,
  MobileProductKardexResponse,
  MobileProductSuggestionInput,
  ProductListResponse,
} from "../types/mobile"
import type { InventoryImportInputRow } from "../features/catalog/inventory-import"

function authorizationHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export type InventoryImportPreview = {
  rows?: {
    rowNumber: number
    productName: string
    branchName: string
    currentStock: number
    targetStock: number
    purchasePrice?: number
    salePrice?: number
  }[]
  errors?: { rowNumber: number; message: string }[]
  canApply?: boolean
  duplicate?: boolean
  applied?: number
}

export function importInventory(
  token: string,
  input: { importId: string; rows: InventoryImportInputRow[]; dryRun: boolean },
): Promise<InventoryImportPreview> {
  return apiRequest("/api/inventory/import", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function getProducts(
  token: string,
  options: {
    search?: string
    lowStock?: boolean
    categoryId?: string
    supplierId?: string
    branchId?: string
    page?: number
    limit?: number
  } = {},
): Promise<ProductListResponse> {
  const query = new URLSearchParams({
    page: String(options.page ?? 1),
    limit: String(options.limit ?? 100),
  })
  if (options.search) query.set("search", options.search)
  if (options.lowStock) query.set("lowStock", "true")
  if (options.categoryId) query.set("categoryId", options.categoryId)
  if (options.supplierId) query.set("supplierId", options.supplierId)
  if (options.branchId) query.set("branchId", options.branchId)

  return apiRequest(`/api/mobile/v1/products?${query.toString()}`, {
    headers: authorizationHeaders(token),
  })
}

export function createProduct(
  token: string,
  input: MobileProductInput,
): Promise<MobileProduct> {
  return apiRequest("/api/mobile/v1/products", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function getProductFormOptions(
  token: string,
): Promise<MobileProductFormOptions> {
  return apiRequest("/api/mobile/v1/products/form-options", {
    headers: authorizationHeaders(token),
  })
}

export function suggestProductFeatures(
  token: string,
  input: MobileProductSuggestionInput,
): Promise<MobileProductFeaturesResponse> {
  return apiRequest("/api/mobile/v1/products/assist", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...input, action: "features" }),
  })
}

export function suggestProductImages(
  token: string,
  input: MobileProductSuggestionInput,
): Promise<MobileProductImageSuggestionsResponse> {
  return apiRequest("/api/mobile/v1/products/assist", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...input, action: "images" }),
  })
}

export function uploadProductPhoto(
  token: string,
  formData: FormData,
): Promise<{ path: string; filename: string }> {
  return apiRequest("/api/mobile/v1/products/photos", {
    method: "POST",
    headers: authorizationHeaders(token),
    body: formData,
  })
}

export function getProduct(
  token: string,
  productId: string,
): Promise<MobileProduct> {
  return apiRequest(
    `/api/mobile/v1/products/${encodeURIComponent(productId)}`,
    {
      headers: authorizationHeaders(token),
    },
  )
}

export function updateProduct(
  token: string,
  productId: string,
  input: MobileProductInput,
): Promise<MobileProduct> {
  return apiRequest(
    `/api/mobile/v1/products/${encodeURIComponent(productId)}`,
    {
      method: "PUT",
      headers: {
        ...authorizationHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  )
}

export function setProductActive(
  token: string,
  productId: string,
  active: boolean,
): Promise<MobileProduct> {
  return apiRequest(
    `/api/mobile/v1/products/${encodeURIComponent(productId)}`,
    {
      method: "PATCH",
      headers: {
        ...authorizationHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ active }),
    },
  )
}

export function deleteProduct(
  token: string,
  productId: string,
): Promise<MobileProductDeleteResult> {
  return apiRequest(
    `/api/mobile/v1/products/${encodeURIComponent(productId)}`,
    {
      method: "DELETE",
      headers: authorizationHeaders(token),
    },
  )
}

export function getProductKardex(
  token: string,
  productId: string,
  options: { page?: number; limit?: number; branchId?: string } = {},
): Promise<MobileProductKardexResponse> {
  const query = new URLSearchParams({
    page: String(options.page ?? 1),
    limit: String(options.limit ?? 50),
  })
  if (options.branchId) query.set("branchId", options.branchId)

  return apiRequest(
    `/api/mobile/v1/products/${encodeURIComponent(productId)}/kardex?${query.toString()}`,
    {
      headers: authorizationHeaders(token),
    },
  )
}

export function getCategories(
  token: string,
): Promise<MobileCategoryListResponse> {
  return apiRequest("/api/categories?parentOnly=true", {
    headers: authorizationHeaders(token),
  })
}

export function createCategory(
  token: string,
  input: MobileCategoryInput,
): Promise<MobileCategorySummary> {
  return apiRequest("/api/categories", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updateCategory(
  token: string,
  categoryId: string,
  input: MobileCategoryInput,
): Promise<MobileCategorySummary> {
  return apiRequest(`/api/categories/${encodeURIComponent(categoryId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function setCategoryActive(
  token: string,
  categoryId: string,
  active: boolean,
): Promise<MobileCategorySummary> {
  return apiRequest(`/api/categories/${encodeURIComponent(categoryId)}`, {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ active }),
  })
}

export function deleteCategory(
  token: string,
  categoryId: string,
): Promise<MobileCategoryDeleteResult> {
  return apiRequest(`/api/categories/${encodeURIComponent(categoryId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function createSubcategory(
  token: string,
  input: MobileCategoryInput,
): Promise<MobileCategorySummary> {
  return apiRequest("/api/subcategories", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updateSubcategory(
  token: string,
  categoryId: string,
  input: MobileCategoryInput,
): Promise<MobileCategorySummary> {
  return apiRequest(`/api/subcategories/${encodeURIComponent(categoryId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function setSubcategoryActive(
  token: string,
  categoryId: string,
  active: boolean,
): Promise<MobileCategorySummary> {
  return apiRequest(`/api/subcategories/${encodeURIComponent(categoryId)}`, {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ active }),
  })
}

export function deleteSubcategory(
  token: string,
  categoryId: string,
): Promise<MobileCategoryDeleteResult> {
  return apiRequest(`/api/subcategories/${encodeURIComponent(categoryId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}
