import { apiRequest } from "./api-client"
import type {
  DashboardStats,
  MobileAttendance,
  MobileBrandAsset,
  MobileBrand,
  MobileBrandInput,
  MobileBrandManagementData,
  MobileBranch,
  MobileBranchInput,
  MobileBranchManagementData,
  MobileCashRecord,
  MobileCashClosurePreview,
  MobileCashWithdrawal,
  MobileCashWithdrawalInput,
  MobileCategoryDeleteResult,
  MobileCategoryInput,
  MobileCategoryListResponse,
  MobileCategorySummary,
  MobileClient,
  MobileClientInput,
  MobileExpense,
  MobileExpenseInput,
  MobileManagedUser,
  MobileRole,
  MobileRoleDeleteResult,
  MobileRoleInput,
  MobileRoleListResponse,
  MobilePermissionsConfiguration,
  MobileRolePermissionsResponse,
  MobileRolePermissionsUpdateResponse,
  MobileRoleToggleResult,
  MobileSale,
  MobileSaleDetail,
  MobileSaleRefund,
  MobileSalesPage,
  MobileSalesStats,
  MobileCashSale,
  MobileQuotation,
  MobileQuotationInput,
  MobileQuotationStatus,
  MobileSupplier,
  MobileSupplierInput,
  MobileSupplierManagementData,
  MobileSupplierPriceHistoryItem,
  MobileUserInput,
  MobileUserManagementData,
  MobileProductInput,
  MobileProduct,
  MobileProductFormOptions,
  MobileProductFeaturesResponse,
  MobileProductImageSuggestionsResponse,
  MobileProductSuggestionInput,
  MobileProductDeleteResult,
  MobileProductKardexResponse,
  MobilePurchase,
  MobilePurchaseInput,
  MobilePurchasePaymentResult,
  MobilePurchaseReceiptInput,
  OpenCashRecordResponse,
  ProductListResponse,
} from "../types/mobile"
import type { SyncOperationResult, SyncRequestOperation } from "./offline/operation-sync"
import type { InventoryImportInputRow } from "../features/catalog/inventory-import"
import type { MobileActiveSession, MobileNotificationPreferences, MobilePrivacySettings } from "../features/account/settings-model"

function authorizationHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export function getDashboardStats(token: string): Promise<DashboardStats> {
  return apiRequest("/api/mobile/v1/dashboard", {
    headers: authorizationHeaders(token),
  })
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
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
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
  const query = new URLSearchParams({ page: String(options.page ?? 1), limit: String(options.limit ?? 100) })
  if (options.search) query.set("search", options.search)
  if (options.lowStock) query.set("lowStock", "true")
  if (options.categoryId) query.set("categoryId", options.categoryId)
  if (options.supplierId) query.set("supplierId", options.supplierId)
  if (options.branchId) query.set("branchId", options.branchId)

  return apiRequest(`/api/mobile/v1/products?${query.toString()}`, {
    headers: authorizationHeaders(token),
  })
}

export function createProduct(token: string, input: MobileProductInput): Promise<MobileProduct> {
  return apiRequest("/api/mobile/v1/products", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function getProductFormOptions(token: string): Promise<MobileProductFormOptions> {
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
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, action: "features" }),
  })
}

export function suggestProductImages(
  token: string,
  input: MobileProductSuggestionInput,
): Promise<MobileProductImageSuggestionsResponse> {
  return apiRequest("/api/mobile/v1/products/assist", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, action: "images" }),
  })
}

export function uploadProductPhoto(token: string, formData: FormData): Promise<{ path: string; filename: string }> {
  return apiRequest("/api/mobile/v1/products/photos", {
    method: "POST",
    headers: authorizationHeaders(token),
    body: formData,
  })
}

export function getProduct(token: string, productId: string): Promise<MobileProduct> {
  return apiRequest(`/api/mobile/v1/products/${encodeURIComponent(productId)}`, {
    headers: authorizationHeaders(token),
  })
}

export function updateProduct(
  token: string,
  productId: string,
  input: MobileProductInput,
): Promise<MobileProduct> {
  return apiRequest(`/api/mobile/v1/products/${encodeURIComponent(productId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function setProductActive(
  token: string,
  productId: string,
  active: boolean,
): Promise<MobileProduct> {
  return apiRequest(`/api/mobile/v1/products/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ active }),
  })
}

export function deleteProduct(token: string, productId: string): Promise<MobileProductDeleteResult> {
  return apiRequest(`/api/mobile/v1/products/${encodeURIComponent(productId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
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

  return apiRequest(`/api/mobile/v1/products/${encodeURIComponent(productId)}/kardex?${query.toString()}`, {
    headers: authorizationHeaders(token),
  })
}

export function getCategories(token: string): Promise<MobileCategoryListResponse> {
  return apiRequest("/api/categories?parentOnly=true", {
    headers: authorizationHeaders(token),
  })
}

export function createCategory(token: string, input: MobileCategoryInput): Promise<MobileCategorySummary> {
  return apiRequest("/api/categories", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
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
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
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
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ active }),
  })
}

export function deleteCategory(token: string, categoryId: string): Promise<MobileCategoryDeleteResult> {
  return apiRequest(`/api/categories/${encodeURIComponent(categoryId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function createSubcategory(token: string, input: MobileCategoryInput): Promise<MobileCategorySummary> {
  return apiRequest("/api/subcategories", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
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
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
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
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ active }),
  })
}

export function deleteSubcategory(token: string, categoryId: string): Promise<MobileCategoryDeleteResult> {
  return apiRequest(`/api/subcategories/${encodeURIComponent(categoryId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getBranches(token: string): Promise<MobileBranch[]> {
  return apiRequest("/api/mobile/v1/branches", { headers: authorizationHeaders(token) })
}

export function getBranchManagementData(token: string): Promise<MobileBranchManagementData> {
  return apiRequest("/api/mobile/v1/branches?manage=true", {
    headers: authorizationHeaders(token),
  })
}

export function createBranch(token: string, input: MobileBranchInput): Promise<MobileBranch> {
  return apiRequest("/api/branches", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function updateBranch(
  token: string,
  branchId: string,
  input: MobileBranchInput,
): Promise<MobileBranch> {
  return apiRequest(`/api/branches/${encodeURIComponent(branchId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function setBranchActive(
  token: string,
  branchId: string,
  active: boolean,
): Promise<MobileBranch> {
  return apiRequest(`/api/branches/${encodeURIComponent(branchId)}`, {
    method: "PATCH",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ active }),
  })
}

export function deleteBranch(token: string, branchId: string): Promise<{ success: boolean }> {
  return apiRequest(`/api/branches/${encodeURIComponent(branchId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getBrandManagementData(token: string): Promise<MobileBrandManagementData> {
  return apiRequest("/api/mobile/v1/brands", { headers: authorizationHeaders(token) })
}

export async function getBrandAssets(token: string): Promise<MobileBrandAsset[]> {
  const response = await apiRequest<{ data?: MobileBrandAsset[] }>("/api/brands/assets", {
    headers: authorizationHeaders(token),
  })
  return response.data ?? []
}

export function uploadBrandLogo(token: string, formData: FormData): Promise<{ path: string }> {
  return apiRequest("/api/uploads/brand-logo", {
    method: "POST",
    headers: authorizationHeaders(token),
    body: formData,
  })
}

export function createBrand(token: string, input: MobileBrandInput): Promise<MobileBrand> {
  return apiRequest("/api/brands", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function updateBrand(
  token: string,
  brandId: string,
  input: MobileBrandInput,
): Promise<MobileBrand> {
  return apiRequest(`/api/brands/${encodeURIComponent(brandId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ name: input.name, logo: input.logo }),
  })
}

export function setBrandActive(token: string, brandId: string, active: boolean): Promise<MobileBrand> {
  return apiRequest(`/api/brands/${encodeURIComponent(brandId)}`, {
    method: "PATCH",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ active }),
  })
}

export function deleteBrand(token: string, brandId: string): Promise<{ success: boolean }> {
  return apiRequest(`/api/brands/${encodeURIComponent(brandId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getClients(token: string, search?: string): Promise<MobileClient[]> {
  const query = new URLSearchParams()
  const normalizedSearch = search?.trim()
  if (normalizedSearch) query.set("search", normalizedSearch)
  const queryString = query.toString()

  return apiRequest(`/api/clients${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

export function getClient(token: string, clientId: string): Promise<MobileClient> {
  return apiRequest(`/api/clients/${encodeURIComponent(clientId)}`, {
    headers: authorizationHeaders(token),
  })
}

export function createClient(token: string, input: MobileClientInput): Promise<MobileClient> {
  return apiRequest("/api/clients", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function updateClient(
  token: string,
  clientId: string,
  input: MobileClientInput,
): Promise<MobileClient> {
  return apiRequest(`/api/clients/${encodeURIComponent(clientId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function setClientActive(
  token: string,
  clientId: string,
  active: boolean,
): Promise<MobileClient> {
  return apiRequest(`/api/clients/${encodeURIComponent(clientId)}`, {
    method: "PATCH",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ active }),
  })
}

export function deleteClient(token: string, clientId: string): Promise<{ success: boolean; message?: string }> {
  return apiRequest(`/api/clients/${encodeURIComponent(clientId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getSupplierManagementData(token: string): Promise<MobileSupplierManagementData> {
  return apiRequest("/api/mobile/v1/suppliers", { headers: authorizationHeaders(token) })
}

export function getSupplierPriceHistory(token: string, supplierId: string): Promise<MobileSupplierPriceHistoryItem[]> {
  return apiRequest(`/api/suppliers/${encodeURIComponent(supplierId)}/price-history`, {
    headers: authorizationHeaders(token),
  })
}

export function createSupplier(token: string, input: MobileSupplierInput): Promise<MobileSupplier> {
  return apiRequest("/api/suppliers", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function updateSupplier(
  token: string,
  supplierId: string,
  input: MobileSupplierInput,
): Promise<MobileSupplier> {
  return apiRequest(`/api/suppliers/${encodeURIComponent(supplierId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function setSupplierActive(token: string, supplierId: string, active: boolean): Promise<MobileSupplier> {
  return apiRequest(`/api/suppliers/${encodeURIComponent(supplierId)}`, {
    method: "PATCH",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ active }),
  })
}

export function deleteSupplier(token: string, supplierId: string): Promise<{ success: boolean; message?: string }> {
  return apiRequest(`/api/suppliers/${encodeURIComponent(supplierId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getRoles(token: string, search?: string): Promise<MobileRoleListResponse> {
  const query = new URLSearchParams()
  const normalizedSearch = search?.trim()
  if (normalizedSearch) query.set("search", normalizedSearch)
  const queryString = query.toString()

  return apiRequest(`/api/roles${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

export function getUserManagementData(token: string, search?: string): Promise<MobileUserManagementData> {
  const normalizedSearch = search?.trim()
  const query = normalizedSearch ? `?${new URLSearchParams({ search: normalizedSearch })}` : ""
  return apiRequest(`/api/mobile/v1/users${query}`, {
    headers: authorizationHeaders(token),
  })
}

export function createUser(token: string, input: MobileUserInput): Promise<MobileManagedUser> {
  return apiRequest("/api/users", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function updateUser(token: string, userId: string, input: MobileUserInput): Promise<MobileManagedUser> {
  return apiRequest(`/api/users/${encodeURIComponent(userId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function setUserStatus(
  token: string,
  userId: string,
  status: "active" | "inactive",
): Promise<{ message: string; user: MobileManagedUser }> {
  return apiRequest(`/api/users/${encodeURIComponent(userId)}/toggle-status`, {
    method: "PATCH",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  })
}

export function deleteUser(token: string, userId: string): Promise<{ message: string }> {
  return apiRequest(`/api/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getRole(token: string, roleId: string): Promise<MobileRole> {
  return apiRequest(`/api/roles/${encodeURIComponent(roleId)}`, {
    headers: authorizationHeaders(token),
  })
}

export function getPermissionsConfiguration(token: string): Promise<MobilePermissionsConfiguration> {
  return apiRequest("/api/permissions", {
    headers: authorizationHeaders(token),
  })
}

export function getRolePermissions(token: string, roleName: string): Promise<MobileRolePermissionsResponse> {
  return apiRequest(`/api/permissions/${encodeURIComponent(roleName)}`, {
    headers: authorizationHeaders(token),
  })
}

export function updateRolePermissions(
  token: string,
  roleName: string,
  permissions: string[],
): Promise<MobileRolePermissionsUpdateResponse> {
  return apiRequest(`/api/permissions/${encodeURIComponent(roleName)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ permissions }),
  })
}

export function createRole(token: string, input: MobileRoleInput): Promise<MobileRole> {
  return apiRequest("/api/roles", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function updateRole(token: string, roleId: string, input: MobileRoleInput): Promise<MobileRole> {
  return apiRequest(`/api/roles/${encodeURIComponent(roleId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function toggleRoleStatus(token: string, roleId: string): Promise<MobileRoleToggleResult> {
  return apiRequest(`/api/roles/${encodeURIComponent(roleId)}/toggle-status`, {
    method: "PATCH",
    headers: authorizationHeaders(token),
  })
}

export function deleteRole(token: string, roleId: string): Promise<MobileRoleDeleteResult> {
  return apiRequest(`/api/roles/${encodeURIComponent(roleId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getSales(
  token: string,
  options: {
    search?: string
    status?: string
    paymentMethod?: string
    dateFilter?: string
    startDate?: string
    endDate?: string
    branchId?: string
    page?: number
    limit?: number
  } = {},
): Promise<MobileSalesPage> {
  const query = new URLSearchParams({
    page: String(options.page ?? 1),
    limit: String(options.limit ?? 30),
  })
  appendSalesFilters(query, options)
  return apiRequest(`/api/mobile/v1/sales?${query.toString()}`, {
    headers: authorizationHeaders(token),
  })
}

export function getSalesStats(
  token: string,
  options: {
    search?: string
    status?: string
    paymentMethod?: string
    dateFilter?: string
    startDate?: string
    endDate?: string
    branchId?: string
  } = {},
): Promise<MobileSalesStats> {
  const query = new URLSearchParams()
  appendSalesFilters(query, options)
  const queryString = query.toString()
  return apiRequest(`/api/sales/stats${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

function appendSalesFilters(query: URLSearchParams, options: {
  search?: string
  status?: string
  paymentMethod?: string
  dateFilter?: string
  startDate?: string
  endDate?: string
  branchId?: string
}) {
  const search = options.search?.trim()
  if (search) query.set("search", search)
  if (options.status && options.status !== "all") query.set("status", options.status)
  if (options.paymentMethod && options.paymentMethod !== "all") query.set("paymentMethod", options.paymentMethod)
  if (options.dateFilter && options.dateFilter !== "all") query.set("dateFilter", options.dateFilter)
  if (options.startDate) query.set("startDate", options.startDate)
  if (options.endDate) query.set("endDate", options.endDate)
  if (options.branchId && options.branchId !== "all") query.set("branchId", options.branchId)
}

export function getSaleDetail(token: string, saleId: string): Promise<MobileSaleDetail> {
  return apiRequest(`/api/mobile/v1/sales/${encodeURIComponent(saleId)}`, {
    headers: authorizationHeaders(token),
  })
}

export function getSaleRefunds(token: string, saleId: string): Promise<MobileSaleRefund[]> {
  return apiRequest(`/api/mobile/v1/sales/${encodeURIComponent(saleId)}/refunds`, {
    headers: authorizationHeaders(token),
  })
}

export function updateSale(
  token: string,
  saleId: string,
  input: {
    branchId: string
    clientId?: string | null
    clientName: string
    items: {
      productId: string
      quantity: number
      price: number
      subtotal: number
      priceType?: "installer" | "customer" | "custom" | null
      serialNumbers?: string[]
    }[]
    subtotal: number
    tax: number
    discount: number
    total: number
    paymentMethod: string
    payments?: { method: string; amount: number }[] | null
    notes?: string | null
    date?: string
  },
): Promise<MobileSaleDetail> {
  return apiRequest(`/api/mobile/v1/sales/${encodeURIComponent(saleId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function cancelSale(
  token: string,
  saleId: string,
  input: { cancelReason?: string; refundMethod?: string },
): Promise<MobileSaleDetail> {
  return apiRequest(`/api/mobile/v1/sales/${encodeURIComponent(saleId)}`, {
    method: "PATCH",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ status: "cancelada", ...input }),
  })
}

export function refundSale(
  token: string,
  saleId: string,
  input: {
    amount: number
    reason: string
    items: { productId: string; quantity: number }[]
    idempotencyKey: string
  },
): Promise<{ success: boolean }> {
  return apiRequest(`/api/mobile/v1/sales/${encodeURIComponent(saleId)}/refunds`, {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function createSale(
  token: string,
  input: {
    branchId: string
    clientId?: string | null
    clientName: string
    date: string
    items: { productId: string; quantity: number; price: number; priceType: "customer" }[]
    paymentMethod: string
    payments: { method: string; amount: number }[]
    subtotal: number
    tax: number
    discount: number
    total: number
    quotationId?: string
  },
): Promise<MobileSale> {
  return apiRequest("/api/mobile/v1/sales", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function getQuotations(
  token: string,
  options: { search?: string; status?: string; dateFilter?: string } = {},
): Promise<MobileQuotation[]> {
  const query = new URLSearchParams()
  if (options.search?.trim()) query.set("search", options.search.trim())
  if (options.status && options.status !== "all") query.set("status", options.status)
  if (options.dateFilter && options.dateFilter !== "all") query.set("dateFilter", options.dateFilter)
  const queryString = query.toString()

  return apiRequest(`/api/quotations${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

export function createQuotation(token: string, input: MobileQuotationInput): Promise<MobileQuotation> {
  return apiRequest("/api/quotations", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function updateQuotation(
  token: string,
  quotationId: string,
  input: MobileQuotationInput,
): Promise<MobileQuotation> {
  return apiRequest(`/api/quotations/${encodeURIComponent(quotationId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function setQuotationStatus(
  token: string,
  quotationId: string,
  status: MobileQuotationStatus,
): Promise<MobileQuotation> {
  return apiRequest(`/api/quotations/${encodeURIComponent(quotationId)}`, {
    method: "PATCH",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  })
}

export function deleteQuotation(token: string, quotationId: string): Promise<{ success: boolean }> {
  return apiRequest(`/api/quotations/${encodeURIComponent(quotationId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getAttendances(token: string): Promise<MobileAttendance[]> {
  return apiRequest("/api/mobile/v1/attendances", { headers: authorizationHeaders(token) })
}

export function checkIn(token: string): Promise<MobileAttendance> {
  return apiRequest("/api/mobile/v1/attendances/check-in", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({}),
  })
}

export function checkOut(token: string): Promise<MobileAttendance> {
  return apiRequest("/api/mobile/v1/attendances/check-out", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({}),
  })
}

export function getCashRecords(
  token: string,
  branchId: string | null,
  options: {
    month?: string
    status?: "open" | "closed"
    search?: string
    startDate?: string
    endDate?: string
  } = {},
): Promise<MobileCashRecord[]> {
  const query = new URLSearchParams()
  if (branchId) query.set("branchId", branchId)
  if (options.month) query.set("month", options.month)
  if (options.status) query.set("status", options.status)
  if (options.search?.trim()) query.set("search", options.search.trim())
  if (options.startDate) query.set("startDate", options.startDate)
  if (options.endDate) query.set("endDate", options.endDate)

  return apiRequest(`/api/mobile/v1/cash-records?${query.toString()}`, {
    headers: authorizationHeaders(token),
  })
}

export function getCashRecordSales(token: string, cashRecordId: string): Promise<MobileCashSale[]> {
  return apiRequest(`/api/mobile/v1/cash-records/${encodeURIComponent(cashRecordId)}/sales`, {
    headers: authorizationHeaders(token),
  })
}

export function getOpenCashRecord(
  token: string,
  branchId: string,
): Promise<OpenCashRecordResponse> {
  return apiRequest(
    `/api/mobile/v1/cash-records/open?branchId=${encodeURIComponent(branchId)}`,
    { headers: authorizationHeaders(token) },
  )
}

export function openCashRecord(
  token: string,
  branchId: string,
  openingBalance: number,
  notes?: string,
): Promise<MobileCashRecord> {
  return apiRequest("/api/mobile/v1/cash-records", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({
      branchId,
      openingBalance,
      ...(notes?.trim() ? { notes: notes.trim() } : {}),
    }),
  })
}

export function closeCashRecord(
  token: string,
  cashRecordId: string,
  finalCashCount: number,
): Promise<MobileCashRecord> {
  return apiRequest(`/api/mobile/v1/cash-records/${encodeURIComponent(cashRecordId)}/close`, {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ finalCashCount }),
  })
}

export function getCashClosurePreview(
  token: string,
  cashRecordId: string,
): Promise<MobileCashClosurePreview> {
  return apiRequest(`/api/mobile/v1/cash-records/${encodeURIComponent(cashRecordId)}/close`, {
    headers: authorizationHeaders(token),
  })
}

export function createCashWithdrawal(
  token: string,
  cashRecordId: string,
  input: MobileCashWithdrawalInput,
): Promise<MobileCashWithdrawal> {
  return apiRequest(`/api/mobile/v1/cash-records/${encodeURIComponent(cashRecordId)}/withdrawals`, {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function getExpenses(
  token: string,
  branchId?: string | null,
  options: {
    search?: string
    category?: string
    date?: string
    dateFrom?: string
    dateTo?: string
    dateFilter?: string
  } = {},
): Promise<MobileExpense[]> {
  const query = new URLSearchParams()
  if (branchId) query.set("branchId", branchId)
  if (options.search?.trim()) query.set("search", options.search.trim())
  if (options.category && options.category !== "all") query.set("category", options.category)
  if (options.date) query.set("date", options.date)
  if (options.dateFrom) query.set("dateFrom", options.dateFrom)
  if (options.dateTo) query.set("dateTo", options.dateTo)
  if (options.dateFilter && options.dateFilter !== "all") query.set("dateFilter", options.dateFilter)
  const queryString = query.toString()

  return apiRequest(`/api/mobile/v1/expenses${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

export function getExpenseCategories(token: string): Promise<string[]> {
  return apiRequest("/api/expenses/categories", {
    headers: authorizationHeaders(token),
  })
}

export function createExpense(token: string, input: MobileExpenseInput): Promise<MobileExpense> {
  return apiRequest("/api/mobile/v1/expenses", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function updateExpense(
  token: string,
  expenseId: string,
  input: MobileExpenseInput,
): Promise<MobileExpense> {
  return apiRequest(`/api/expenses/${encodeURIComponent(expenseId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function deleteExpense(token: string, expenseId: string): Promise<unknown> {
  return apiRequest(`/api/expenses/${encodeURIComponent(expenseId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getPurchases(token: string, branchId?: string | null): Promise<MobilePurchase[]> {
  const query = new URLSearchParams()
  if (branchId && branchId !== "all") query.set("branchId", branchId)
  const queryString = query.toString()

  return apiRequest(`/api/purchases${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

export function getPurchase(token: string, purchaseId: string): Promise<MobilePurchase> {
  return apiRequest(`/api/purchases/${encodeURIComponent(purchaseId)}`, {
    headers: authorizationHeaders(token),
  })
}

export function createPurchase(token: string, input: MobilePurchaseInput): Promise<MobilePurchase> {
  return apiRequest("/api/purchases", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function updatePurchase(
  token: string,
  purchaseId: string,
  input: MobilePurchaseInput,
): Promise<MobilePurchase> {
  return apiRequest(`/api/purchases/${encodeURIComponent(purchaseId)}`, {
    method: "PUT",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function deletePurchase(token: string, purchaseId: string): Promise<unknown> {
  return apiRequest(`/api/purchases/${encodeURIComponent(purchaseId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function receivePurchase(
  token: string,
  purchaseId: string,
  input: MobilePurchaseReceiptInput,
): Promise<MobilePurchase> {
  return apiRequest(`/api/purchases/${encodeURIComponent(purchaseId)}/receive`, {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
}

export function payPurchase(token: string, purchaseId: string): Promise<MobilePurchasePaymentResult> {
  return apiRequest(`/api/purchases/${encodeURIComponent(purchaseId)}/pay`, {
    method: "POST",
    headers: authorizationHeaders(token),
  })
}

export function syncMobileOperations(
  token: string,
  operations: SyncRequestOperation[],
): Promise<{ results: SyncOperationResult[] }> {
  return apiRequest("/api/mobile/v1/sync", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ operations }),
  })
}

export function createMobileInstallation(
  token: string,
  installation: Record<string, unknown>,
): Promise<unknown> {
  return apiRequest("/api/installations", {
    method: "POST",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(installation),
  })
}

export function uploadMobileInstallationPhoto(
  token: string,
  formData: FormData,
): Promise<{ url: string }> {
  return apiRequest("/api/uploads/installation-warranty", {
    method: "POST",
    headers: authorizationHeaders(token),
    body: formData,
  })
}

export function deleteMobileInstallation(token: string, installationId: string): Promise<unknown> {
  return apiRequest(`/api/installations/${encodeURIComponent(installationId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getMobilePrivacySettings(
  token: string,
): Promise<{ success: boolean; data: MobilePrivacySettings }> {
  return apiRequest("/api/users/privacy-settings", {
    headers: authorizationHeaders(token),
  })
}

export function updateMobilePrivacySettings(
  token: string,
  settings: MobilePrivacySettings,
): Promise<{ success: boolean; data: MobilePrivacySettings }> {
  return apiRequest("/api/users/privacy-settings", {
    method: "PATCH",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  })
}

export function getMobileActiveSessions(
  token: string,
): Promise<{ success: boolean; data: MobileActiveSession[] }> {
  return apiRequest("/api/sessions/active", {
    headers: authorizationHeaders(token),
  })
}

export function revokeMobileSession(token: string, sessionId: string): Promise<unknown> {
  return apiRequest("/api/sessions/active", {
    method: "DELETE",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId }),
  })
}

export function revokeOtherMobileSessions(token: string): Promise<{ success: boolean; message?: string }> {
  return apiRequest("/api/sessions/active", {
    method: "POST",
    headers: authorizationHeaders(token),
  })
}

export function getMobileNotificationSettings(token: string): Promise<{ success: boolean; data: { notifications?: unknown } }> {
  return apiRequest("/api/users/settings", {
    headers: authorizationHeaders(token),
  })
}

export function updateMobileNotificationSettings(
  token: string,
  settings: MobileNotificationPreferences,
): Promise<{ success: boolean; message?: string }> {
  return apiRequest("/api/users/settings", {
    method: "PATCH",
    headers: { ...authorizationHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ notifications: settings }),
  })
}

export function restoreMobileDatabaseBackup(
  token: string,
  file: Blob,
  filename: string,
  confirmationText: string,
): Promise<{ success: boolean; message?: string }> {
  const formData = new FormData()
  formData.append("backupFile", file, filename)
  formData.append("confirmationText", confirmationText.trim().toUpperCase())

  return apiRequest("/api/admin/database/restore", {
    method: "POST",
    headers: authorizationHeaders(token),
    body: formData,
  })
}