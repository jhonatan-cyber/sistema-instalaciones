/**
 * Order Domain Types and Logic
 * Core business logic for store orders
 */

import {
  OrderValidationError,
  InsufficientStockError,
  ProductNotFoundError,
} from "./errors"

/* ============================================================================
 * Types
 * ============================================================================ */

export type OrderLineKind = "catalog"

export type CatalogOrderLine = {
  kind: "catalog"
  productId: string
  productCatalogId: string
  productName: string
  productCode: string
  productPhoto: string | null
  quantity: number
  unitPrice: number
  subtotal: number
  inventoryAllocations: Array<{ id: string; quantity: number }>
}

export type OrderLine = CatalogOrderLine

export type OrderInput = {
  idempotencyKey?: string | null
  customer: {
    name: string
    email: string
    phone: string
    address: string
  }
  items: Array<{
    productId: string
    quantity: number
  }>
  tax: number
  discount: number
  deliveryMethod: string
  paymentMethod: string
  notes?: string | null
  voucherImage?: {
    fileName: string
    mimeType: string
    size: number
    dataBase64: string
  } | null
}

export type OrderCalculation = {
  orderLines: OrderLine[]
  subtotal: number
  tax: number
  discount: number
  total: number
}

/* ============================================================================
 * Stock Allocation Logic
 * ============================================================================ */

export type InventoryItem = {
  id: string
  stock: number
}

export const ALLOWED_DELIVERY_METHODS = new Set(["pickup", "delivery"])
export const ALLOWED_PAYMENT_METHODS = new Set(["cash", "qr", "transfer"])

export function getCatalogStock(inventories: Array<{ stock: number; status: string }>): number {
  return inventories
    .filter((inventory) => inventory.status === "active")
    .reduce((total, inventory) => total + Math.max(0, inventory.stock), 0)
}

export function buildStockAllocation<T extends { id: string; stock: number }>(
  items: T[],
  quantity: number,
): Array<{ id: string; quantity: number }> {
  const allocations: Array<{ id: string; quantity: number }> = []

  for (const item of items
    .filter((entry) => entry.stock > 0)
    .sort((left, right) => right.stock - left.stock)) {
    const totalAssigned = allocations.reduce((sum, allocation) => sum + allocation.quantity, 0)
    const remaining = quantity - totalAssigned

    if (remaining <= 0) {
      break
    }

    const assigned = Math.min(item.stock, remaining)

    if (assigned <= 0) {
      continue
    }

    allocations.push({
      id: item.id,
      quantity: assigned,
    })
  }

  const totalAssigned = allocations.reduce((sum, allocation) => sum + allocation.quantity, 0)

  if (totalAssigned < quantity) {
    throw new InsufficientStockError("product")
  }

  return allocations
}

export function buildOrderLines(
  payload: OrderInput,
  catalogProducts: Array<{
    id: string
    name: string
    code: string | null
    photo: string | null
    photos: string[]
    salePrice: number
    inventories: Array<{ id: string; stock: number; status: string }>
  }>,
  options?: {
    enforceStock?: boolean
  },
): OrderLine[] {
  const enforceStock = options?.enforceStock ?? true
  const catalogProductsById = new Map(catalogProducts.map((product) => [product.id, product]))

  return payload.items.map((item) => {
    const catalogProduct = catalogProductsById.get(item.productId)

    if (!catalogProduct) {
      throw new ProductNotFoundError(item.productId)
    }

    const availableStock = getCatalogStock(catalogProduct.inventories)

    if (enforceStock && availableStock < item.quantity) {
      throw new InsufficientStockError(catalogProduct.name)
    }

    const inventoryAllocations = enforceStock
      ? buildStockAllocation(
          catalogProduct.inventories.map((inventory) => ({
            id: inventory.id,
            stock: inventory.stock,
          })),
          item.quantity,
        )
      : []

    return {
      kind: "catalog",
      productId: catalogProduct.id,
      productCatalogId: catalogProduct.id,
      productName: catalogProduct.name,
      productCode: catalogProduct.code ?? catalogProduct.id,
      productPhoto: catalogProduct.photo ?? catalogProduct.photos[0] ?? null,
      quantity: item.quantity,
      unitPrice: catalogProduct.salePrice,
      subtotal: catalogProduct.salePrice * item.quantity,
      inventoryAllocations,
    }
  })
}

export function calculateOrderTotal(orderLines: OrderLine[], tax: number, discount: number): OrderCalculation {
  const subtotal = orderLines.reduce((acc, line) => acc + line.subtotal, 0)
  const total = Math.max(0, subtotal + tax - discount)

  return {
    orderLines,
    subtotal,
    tax,
    discount,
    total,
  }
}

/* ============================================================================
 * Validation
 * ============================================================================ */

export function assertValidOrderInput(input: unknown): asserts input is OrderInput {
  if (!input || typeof input !== "object") {
    throw new OrderValidationError("INVALID_INPUT", "Datos inválidos")
  }

  const data = input as Record<string, unknown>

  if (!data.customer || typeof data.customer !== "object") {
    throw new OrderValidationError("INVALID_CUSTOMER", "El cliente es requerido")
  }

  const customer = data.customer as Record<string, unknown>

  if (!customer.name || typeof customer.name !== "string" || !customer.name.trim()) {
    throw new OrderValidationError("INVALID_CUSTOMER_NAME", "El nombre es requerido")
  }

  if (customer.email !== undefined && customer.email !== null) {
    if (typeof customer.email !== "string") {
      throw new OrderValidationError("INVALID_CUSTOMER_EMAIL", "El email no es válido")
    }

    const normalizedEmail = customer.email.trim().toLowerCase()
    if (normalizedEmail.length > 0) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailPattern.test(normalizedEmail)) {
        throw new OrderValidationError("INVALID_CUSTOMER_EMAIL", "El email no es válido")
      }
    }
  }

  if (!customer.phone || typeof customer.phone !== "string" || !customer.phone.trim()) {
    throw new OrderValidationError("INVALID_CUSTOMER_PHONE", "El teléfono es requerido")
  }

  const deliveryMethod =
    typeof data.deliveryMethod === "string" && data.deliveryMethod.trim().length > 0
      ? data.deliveryMethod.trim()
      : "pickup"

  if (!ALLOWED_DELIVERY_METHODS.has(deliveryMethod)) {
    throw new OrderValidationError("INVALID_DELIVERY_METHOD", "El método de entrega no es válido")
  }

  if (
    deliveryMethod === "delivery" &&
    (!customer.address || typeof customer.address !== "string" || !customer.address.trim())
  ) {
    throw new OrderValidationError("INVALID_CUSTOMER_ADDRESS", "La dirección es requerida")
  }

  const paymentMethod =
    typeof data.paymentMethod === "string" && data.paymentMethod.trim().length > 0
      ? data.paymentMethod.trim()
      : "qr"

  if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
    throw new OrderValidationError("INVALID_PAYMENT_METHOD", "El método de pago no es válido")
  }

  if (typeof data.tax !== "number" || !Number.isFinite(data.tax) || data.tax < 0) {
    throw new OrderValidationError("INVALID_TAX", "El costo adicional no es válido")
  }

  if (typeof data.discount !== "number" || !Number.isFinite(data.discount) || data.discount < 0) {
    throw new OrderValidationError("INVALID_DISCOUNT", "El descuento no es válido")
  }

  if (
    data.idempotencyKey !== undefined &&
    data.idempotencyKey !== null &&
    (typeof data.idempotencyKey !== "string" || !/^[a-zA-Z0-9:_-]{8,128}$/.test(data.idempotencyKey))
  ) {
    throw new OrderValidationError("INVALID_IDEMPOTENCY_KEY", "La clave de idempotencia no es válida")
  }

  if (data.notes !== undefined && data.notes !== null && typeof data.notes !== "string") {
    throw new OrderValidationError("INVALID_NOTES", "Las notas del pedido no son válidas")
  }

  if (data.voucherImage !== undefined && data.voucherImage !== null) {
    if (typeof data.voucherImage !== "object" || Array.isArray(data.voucherImage)) {
      throw new OrderValidationError("INVALID_VOUCHER_IMAGE", "El voucher es inválido")
    }

    const voucher = data.voucherImage as Record<string, unknown>
    const fileName = typeof voucher.fileName === "string" ? voucher.fileName.trim() : ""
    const mimeType = typeof voucher.mimeType === "string" ? voucher.mimeType.trim() : ""
    const size = typeof voucher.size === "number" ? voucher.size : Number.NaN
    const dataBase64 = typeof voucher.dataBase64 === "string" ? voucher.dataBase64.trim() : ""

    if (!fileName || !mimeType || !Number.isFinite(size) || size <= 0 || !dataBase64) {
      throw new OrderValidationError("INVALID_VOUCHER_IMAGE", "El voucher es inválido")
    }
  }

  if (!Array.isArray(data.items) || data.items.length === 0) {
    throw new OrderValidationError("INVALID_ITEMS", "Los items son requeridos")
  }

  for (const item of data.items as Array<unknown>) {
    if (!item || typeof item !== "object") {
      throw new OrderValidationError("INVALID_ITEM", "Item inválido")
    }

    const itemData = item as Record<string, unknown>

    if (!itemData.productId || typeof itemData.productId !== "string") {
      throw new OrderValidationError("INVALID_ITEM_PRODUCT_ID", "El productId es requerido")
    }

    if (
      typeof itemData.quantity !== "number" ||
      !Number.isInteger(itemData.quantity) ||
      itemData.quantity < 1
    ) {
      throw new OrderValidationError("INVALID_ITEM_QUANTITY", "La cantidad debe ser mayor a 0")
    }
  }
}

/* ============================================================================
 * Payment Status Helpers
 * ============================================================================ */

export const ALLOWED_PAYMENT_STATUSES = new Set([
  "pending",
  "pending_payment",
  "pending_qr",
  "manual_review",
  "email_detected",
  "paid",
  "expired",
  "cancelled",
])

export function isValidPaymentStatus(status: string): boolean {
  return ALLOWED_PAYMENT_STATUSES.has(status)
}

export function getNextOrderStatusForPaymentStatus(
  paymentStatus: string,
  currentOrderStatus: string,
): string {
  if (paymentStatus === "paid") {
    return "confirmed"
  }

  if (paymentStatus === "cancelled") {
    return "cancelled"
  }

  return currentOrderStatus
}
