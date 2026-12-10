export type DashboardStats = {
  todaySalesTotal: number
  todaySalesCount: number
  totalProducts: number
  lowStockCount: number
  pendingCommissionsTotal: number
  pendingCommissionsCount: number
  recentSales: {
    id: string
    clientName: string
    total: number
    createdAt: string
  }[]
  operationalAlerts: {
    id: string
    severity: "high" | "medium" | "info"
    title: string
    description: string
    href: string
    metric: number
  }[]
}

export type MobileProduct = {
  id: string
  name: string
  catalogProductId?: string | null
  code?: string | null
  sn?: string | null
  category?: string | Pick<MobileCategorySummary, "id" | "name"> | null
  categoryId?: string | null
  subcategoryId?: string | null
  subcategory?: string | Pick<MobileCategorySummary, "id" | "name"> | null
  brand?: string | { id?: string; name: string } | null
  brandId?: string | null
  model?: string | null
  description?: string | null
  supplier?: string | { id?: string; name: string } | null
  supplierId?: string | null
  branchName?: string | null
  nextArrivalDate?: string | null
  createdAt?: string | null
  createdByName?: string | null
  active?: boolean
  purchasePrice?: number | string | null
  photo?: string | null
  photos?: string[]
  compatibleProducts?: {
    id: string
    code: string | null
    name: string
    model: string | null
    photo: string | null
    photos: string[]
    category: { id: string; name: string }
    brand: { id: string; name: string } | null
  }[]
  branchId?: string | null
  branchType?: string | null
  stock: number
  totalStock?: number
  minimumStock?: number
  unit?: string
  salePrice?: number | string
  installerPrice?: number | string
  customerPrice?: number | string
  branchProducts?: {
    id: string
    active?: boolean
    branchId?: string | null
    branchName?: string | null
    branchType?: string | null
    branch?: { id: string; name: string; type?: string } | null
    stock: number
    minimumStock?: number
    purchasePrice?: number | string | null
    salePrice?: number | string
    installerPrice?: number | string
    customerPrice?: number | string
  }[]
}

export type ProductListResponse = {
  data: MobileProduct[]
  pagination: {
    total: number
    totalPages: number
  }
  permissions?: MobileProductPermissions
}

export type MobileProductPermissions = {
  create: boolean
  edit: boolean
  delete: boolean
  kardex: boolean
}

export type MobileProductDeleteResult = {
  message: string
  deletedProducts: number
  deletedCatalog: boolean
}

export type MobileProductKardexMovement = {
  id: string
  date: string
  type: "entrada" | "salida" | "transferencia" | "ajuste"
  source: "compra" | "venta" | "transferencia" | "ajuste" | "devolucion" | "retiro" | "otro"
  quantity: number
  title?: string
  stockBefore: number | null
  stockAfter: number | null
  branchName: string | null
  userName: string
  notes: string | null
  referenceCode: string | null
  clientName?: string | null
}

export type MobileProductKardexStats = {
  entries: number
  exits: number
  transfers: number
}

export type MobileProductKardexResponse = {
  product: Pick<MobileProduct, "id" | "name" | "code">
  movements: MobileProductKardexMovement[]
  total: number
  stats?: MobileProductKardexStats
}

export type MobileProductInput = {
  code?: string
  name: string
  categoryId: string
  parentId?: string | null
  salePrice: number
  purchasePrice?: number
  minimumStock?: number
  brandId?: string | null
  brand?: string | null
  model?: string | null
  supplierId?: string | null
  description?: string | null
  unit?: string
  photo?: string | null
  photos?: string[]
}

export type MobileProductFormOptions = {
  brands: Pick<MobileBrand, "id" | "name">[]
  suppliers: Pick<MobileSupplier, "id" | "name">[]
  customerPriceMultiplier: number
}

export type MobileProductSuggestionInput = {
  name: string
  brandName?: string | null
  model?: string | null
  categoryName?: string | null
  description?: string | null
}

export type MobileProductFeaturesResponse = {
  features: string[]
}

export type MobileProductImageSuggestion = {
  id: string
  imageUrl: string
  thumbnailUrl: string
  title: string
  sourceDomain: string
  matchLabel: "high" | "medium" | "low"
  totalScore: number
}

export type MobileProductImageSuggestionsResponse = {
  suggestions: MobileProductImageSuggestion[]
  queries: string[]
}

export type MobileCategorySummary = {
  id: string
  name: string
  description?: string | null
  parentId?: string | null
  active: boolean
  _count?: { products?: number; subProducts?: number }
}

export type MobileCategory = MobileCategorySummary & {
  children?: MobileCategorySummary[]
}

export type MobileCategoryListResponse = {
  data: MobileCategory[]
  count: number
}

export type MobileCategoryInput = {
  name: string
  description?: string | null
  parentId?: string | null
}

export type MobileCategoryDeleteResult = {
  success: boolean
  message: string
  action: "deleted" | "deactivated"
}

export type MobileBranch = {
  id: string
  name: string
  address?: string | null
  phone?: string | null
  email?: string | null
  type?: "branch" | "warehouse" | string
  active?: boolean
  createdAt?: string
}

export type MobileBranchInput = Pick<MobileBranch, "name" | "address" | "phone" | "email" | "type"> & {
  id?: string
}

export type MobileBranchPermissions = {
  create: boolean
  edit: boolean
  delete: boolean
}

export type MobileBranchManagementData = {
  branches: MobileBranch[]
  permissions: MobileBranchPermissions
}

export type MobileBrand = {
  id: string
  name: string
  logo: string | null
  active: boolean
  createdAt: string
  updatedAt?: string
  _count?: { products: number }
}

export type MobileBrandInput = {
  id?: string
  name: string
  logo: string | null
}

export type MobileBrandAsset = {
  name: string
  path: string
}

export type MobileBrandPermissions = {
  create: boolean
  edit: boolean
  delete: boolean
  activate: boolean
  deactivate: boolean
}

export type MobileBrandManagementData = {
  brands: MobileBrand[]
  permissions: MobileBrandPermissions
}

export type MobileClient = {
  id: string
  firstName: string
  lastName: string
  ci: string | null
  phone: string | null
  address: string | null
  totalPurchases: number | string
  creditBalance: number | string
  active: boolean
  createdAt: string
}

export type MobileClientInput = {
  firstName: string
  lastName: string
  ci?: string | null
  phone?: string | null
  address?: string | null
}

export type MobileSupplier = {
  id: string
  name: string
  company: string | null
  phone: string
  email: string | null
  address: string | null
  totalPurchases: number | string
  active: boolean
  createdAt: string
}

export type MobileSupplierInput = {
  name: string
  company?: string | null
  phone: string
  email?: string | null
  address?: string | null
}

export type MobileSupplierPermissions = {
  create: boolean
  edit: boolean
  delete: boolean
  details: boolean
}

export type MobileSupplierManagementData = {
  suppliers: MobileSupplier[]
  permissions: MobileSupplierPermissions
}

export type MobilePurchaseStatus =
  | "borrador"
  | "pendiente"
  | "recibida"
  | "parcial"
  | "pagada"
  | "anulada"
  | "cancelada"
  | "finalizado"

export type MobilePurchaseItem = {
  id: string
  productId: string
  productName: string
  quantity: number
  receivedQuantity?: number | string | null
  price: number | string
  subtotal: number | string
  product?: Pick<MobileProduct, "id" | "name" | "model" | "code"> | null
}

export type MobilePurchase = {
  id: string
  date: string
  createdAt?: string
  status: MobilePurchaseStatus | string
  supplierId: string
  supplier?: Pick<MobileSupplier, "id" | "name" | "phone" | "company"> | null
  supplierName?: string | null
  buyerUserId: string
  buyer?: { id: string; firstName?: string; lastName?: string; name?: string } | null
  branchId: string
  branch?: Pick<MobileBranch, "id" | "name"> | null
  items: MobilePurchaseItem[]
  subtotal: number | string
  tax: number | string
  total: number | string
  paymentMethod: "efectivo" | "transferencia" | "qr" | string
  notes?: string | null
}

export type MobilePurchaseInput = {
  date: string
  supplierId: string
  buyerUserId: string
  branchId: string
  items: {
    productId: string
    productName?: string
    quantity: number
    price: number
    subtotal: number
  }[]
  subtotal: number
  tax: number
  total: number
  paymentMethod: "efectivo" | "transferencia" | "qr"
  notes?: string | null
  status: MobilePurchaseStatus
}

export type MobilePurchaseReceiptInput = {
  items: { purchaseItemId: string; quantity: number }[]
}

export type MobilePurchasePaymentResult = {
  purchase: MobilePurchase
  duplicate: boolean
}

export type MobileManagedUser = {
  id: string
  ci: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  roleId: string | null
  role: string | null
  roleDetails?: { id: string; name: string; description: string | null } | null
  branchId: string | null
  branch?: { id: string; name: string } | null
  address: string | null
  status: string
  createdAt: string
}

export type MobileUserInput = {
  ci: string
  firstName: string
  lastName: string
  email: string
  phone?: string | null
  roleId?: string | null
  branchId?: string | null
  address?: string | null
  password?: string
}

export type MobileUserManagementPermissions = {
  create: boolean
  edit: boolean
  delete: boolean
}

export type MobileUserManagementData = {
  users: MobileManagedUser[]
  permissions: MobileUserManagementPermissions
}

export type MobileSupplierPriceHistoryItem = {
  id: string
  purchaseId: string
  date: string
  branchName: string
  productId: string
  productName: string
  productCode: string | null
  quantity: number
  price: number
}

export type MobileRole = {
  id: string
  name: string
  description: string | null
  permissions: string[]
  status: string
  createdAt: string
  userCount?: number
  users?: {
    id: string
    firstName: string
    lastName: string
    email: string
    status?: string
  }[]
  _count?: { users: number }
}

export type MobileRoleInput = {
  name: string
  description?: string | null
  permissions: string[]
}

export type MobileRoleListResponse = {
  data: MobileRole[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export type MobilePermissionsConfiguration = {
  modules: string[]
  actions: string[]
  moduleActions: Record<string, string[]>
  defaultPermissions: Record<string, string[]>
}

export type MobileRolePermissionsResponse = {
  roleName: string
  permissions: string[]
  availableModules: string[]
  availableActions: string[]
  moduleActions: Record<string, string[]>
}

export type MobileRolePermissionsUpdateResponse = {
  message: string
  roleName: string
  permissions: string[]
  synchronizedPermissions: string[]
}

export type MobileRoleDeleteResult = {
  message: string
  affectedUsers: number
  usersUpdated: boolean
  usersDeactivated: boolean
}

export type MobileRoleToggleResult = {
  message: string
  role: MobileRole
}

export type MobileRoleManagementPermissions = {
  view: boolean
  create: boolean
  edit: boolean
  delete: boolean
}

export type MobileSale = {
  id: string
  date: string
  clientName: string | null
  total: number
  paymentMethod: string
  status: string
  branchId?: string | null
  branchName?: string | null
  sellerName?: string | null
  subtotal?: number
  tax?: number
  discount?: number
  payments?: { method: string; amount: number }[] | null
  items?: MobileSaleItem[]
}

export type MobileSaleItem = {
  id?: string
  productId: string | null
  productName?: string | null
  product?: { name?: string | null } | null
  quantity: number
  price: number
  subtotal: number
  priceType?: "installer" | "customer" | "custom" | null
  serialNumbers?: string[]
}

export type MobileSaleDetail = MobileSale & {
  clientId?: string | null
  branchId: string
  branchName?: string | null
  items: MobileSaleItem[]
  subtotal: number
  tax: number
  discount: number
  payments?: { method: string; amount: number }[] | null
  notes?: string | null
  sellerName?: string | null
  createdAt?: string
}

export type MobileSaleRefund = {
  id: string
  saleId: string
  amount: number
  reason?: string | null
  notes?: string | null
  timestamp?: string
  items: { productId: string; quantity: number }[]
}

export type MobileSalesPage = {
  data: MobileSale[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export type MobileSalesStats = {
  totalSales: number
  completedSales: number
  pendingSales: number
  cancelledSales: number
  totalSold: number
  totalCompleted: number
  totalCancelled: number
}

export type MobileCashSale = MobileSale & {
  items: MobileSaleItem[]
  sellerName?: string | null
}

export type MobileQuotationStatus = "activa" | "vencida" | "convertida"

export type MobileQuotationItem = {
  id?: string
  productId: string | null
  productName: string | null
  quantity: number
  price: number
  subtotal: number
}

export type MobileQuotation = {
  id: string
  date: string
  clientId: string | null
  clientName: string | null
  clientPhone: string | null
  sellerUserId: string
  sellerName: string
  items: MobileQuotationItem[]
  subtotal: number
  tax: number
  discount: number
  shippingCost: number
  installationCost: number
  iva: number
  installationDetail: string | null
  notes: string | null
  total: number
  validUntil: string
  status: MobileQuotationStatus
  convertedToSaleId: string | null
  createdAt: string
}

export type MobileQuotationInput = {
  date: string
  clientId: string | null
  clientName: string | null
  clientPhone: string | null
  sellerUserId: string
  items: Omit<MobileQuotationItem, "id">[]
  subtotal: number
  tax: number
  discount: number
  shippingCost: number
  installationCost: number
  iva: number
  installationDetail: string | null
  notes: string | null
  total: number
  validUntil: string
  status: MobileQuotationStatus
}

export type MobileAttendance = {
  id: string
  date: string
  checkIn: string | null
  checkOut: string | null
  status: string
}

export type MobileCashRecord = {
  id: string
  date: string
  openingBalance?: number | string | null
  initialBalance?: number | string | null
  closingBalance: number | string
  branchId: string
  branchName?: string | null
  cashCode?: string | null
  cashIncome?: number | string
  qrIncome?: number | string
  cardIncome?: number | string
  transferIncome?: number | string
  cashExpenses?: number | string
  status?: string
  closedAt?: string | null
  notes?: string | null
  metadata?: {
    paymentMethods?: Record<string, { count?: number }>
    cancelledSales?: { count?: number }
    expenseRecords?: { count?: number }
  } | null
}

export type MobileCashClosurePreview = {
  expectedCash: number
}

export type MobileCashWithdrawalInput = {
  amount: number
  reason: string
  notes?: string
  idempotencyKey: string
}

export type MobileCashWithdrawal = {
  idempotencyKey: string
  cashRecordId: string
  amount: number | string
  reason: string
  notes: string | null
  cashAvailable?: number
}

export type OpenCashRecordResponse = {
  isOpen: boolean
  cashRecord?: MobileCashRecord
  message?: string
}

export type MobileExpense = {
  id: string
  date: string
  description: string
  amount: number | string
  category: string
  branchId?: string | null
  branchName?: string | null
  branch?: { id: string; name: string } | null
  responsibleUserId?: string | null
  responsible?: { id: string; firstName: string; lastName: string } | null
  notes?: string | null
  createdAt?: string
}

export type MobileExpenseInput = {
  branchId: string
  date: string
  description: string
  amount: number
  category: string
  responsibleUserId?: string
  notes?: string | null
}