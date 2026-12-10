export interface ProductBranchStock {
  branchId: string
  branchName: string
  branchType?: "branch" | "warehouse" | "unknown"
  stock: number
}

export interface Product {
  id: string
  code?: string | null
  sku?: string | null
  name: string
  model?: string | null
  description: string | null
  compatibleProducts?: Product[]
  price: number
  originalPrice?: number | null
  discountPercent?: number | null
  onSale?: boolean
  saleEndDate?: string | null
  nextArrivalDate?: string | null
  createdAt?: string | null
  image_url: string | null
  images?: string[]
  stock: number
  branchStocks?: ProductBranchStock[]
  minimumStock?: number
  category: string | null
  categoryId?: string | null
  subcategoryId?: string | null
  brand?: string | null
  brandId?: string | null
  brandLogo?: string | null
  // Camera-specific technical specifications
  resolution?: string
  night_vision?: boolean
  weather_resistance?: string
  field_of_view?: string
  storage_capacity?: string
  connectivity?: string[]
  sensor_type?: string
  lens_focal_length?: string
  power_consumption?: string
  operating_temperature?: string
}

export interface Category {
  id: string
  name: string
  icon: string | null
  description: string | null
  active: boolean
  parentId?: string | null
  parent?: Category | null
  children?: Category[]
}

export interface Brand {
  id: string
  name: string
  logo: string | null
  active: boolean
}

export interface CatalogLoadResult {
  ok: boolean
  products: Product[]
  error: string | null
  sourceUrl: string
  status?: number
}

export interface ProductDetailLoadResult {
  ok: boolean
  product: Product | null
  error: string | null
  sourceUrl: string
  status?: number
}

export interface CategoryLoadResult {
  ok: boolean
  categories: Category[]
  error: string | null
  sourceUrl: string
  status?: number
}

export interface BrandLoadResult {
  ok: boolean
  brands: Brand[]
  error: string | null
  sourceUrl: string
  status?: number
}

export interface StoreSettings {
  checkoutQrImageUrl?: string | null
  facebookUrl?: string | null
  instagramUrl?: string | null
  tiktokUrl?: string | null
  youtubeUrl?: string | null
}

export interface StoreSettingsLoadResult {
  ok: boolean
  settings: StoreSettings | null
  error: string | null
  sourceUrl: string
  status?: number
}

export interface StoreOrderCustomer {
  name: string | null
  email: string | null
  phone: string | null
  address: string | null
}

export interface StoreOrderItem {
  productId: string
  productName: string
  productPrice: number
  quantity: number
}

export interface StoreOrder {
  id: string
  orderId: string
  code?: string | null
  customer: StoreOrderCustomer | null
  items: StoreOrderItem[]
  total: number | null
  status: string | null
  createdAt: string | null
  updatedAt: string | null
}

export interface OrderLookupResult {
  ok: boolean
  order: StoreOrder | null
  error: string | null
  sourceUrl: string
  status?: number
}

export interface CartItem extends Product {
  quantity: number
}

export interface Customer {
  name: string
  email?: string
  phone: string | null
  address: string
  company?: string | null
}

export interface OrderVoucherImage {
  fileName: string
  mimeType: string
  size: number
  dataBase64: string
}

export interface OrderRequest {
  idempotencyKey?: string
  customer: Customer
  items: {
    product_id: string
    product_name: string
    product_price: number
    quantity: number
  }[]
  total: number
  tax?: number
  discount?: number
  notes?: string
  deliveryMethod?: string
  paymentMethod?: string
  voucherImage?: OrderVoucherImage | null
}

export interface OrderResponse {
  orderId: string
  orderCode?: string
  success: boolean
  message?: string
  /** remote: confirmado por el dashboard. pending: guardado en cola local y pendiente de envío. */
  mode?: "remote" | "pending"
  localId?: string
}

// Camera Store Specific Types
export interface CameraFilter {
  categories: string[]
  resolutionRange: [number, number]
  features: string[]
  priceRange: [number, number]
  nightVision: boolean
  weatherResistance: string[]
}

export interface ProductComparison {
  products: Product[]
  selectedSpecs: string[]
}

export interface QuoteRequest {
  customer: Customer
  products: {
    product_id: string
    quantity: number
    notes?: string
  }[]
  project_type: 'residential' | 'commercial' | 'industrial'
  installation_required: boolean
  notes?: string
  source?: string
}

export interface QuoteRequestCreateResult {
  success: boolean
  request: {
    id: string
    code: string
    status: string
    createdAt: string
  }
}
