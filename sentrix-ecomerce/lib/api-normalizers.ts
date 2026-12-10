import { rewriteImageUrl } from "./api-image-urls"
import type {
  Brand,
  Category,
  StoreOrder,
  StoreOrderCustomer,
  StoreOrderItem,
} from "./types"

export function toText(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

export function toBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase()
    if (normalized === "true") return true
    if (normalized === "false") return false
  }

  return undefined
}

export function toTextArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined

  const values = value
    .map((item) => toText(item))
    .filter((item): item is string => item !== null)
  return values.length > 0 ? values : undefined
}

export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

export function extractCollection(
  payload: unknown,
  keys: string[],
): unknown[] | null {
  if (Array.isArray(payload)) {
    return payload
  }

  if (!isPlainObject(payload)) {
    return null
  }

  const record = payload as Record<string, unknown>

  for (const key of keys) {
    const value = record[key]
    if (Array.isArray(value)) {
      return value
    }
  }

  return null
}

export function extractRecord(
  payload: unknown,
  keys: string[],
): Record<string, unknown> | null {
  if (!isPlainObject(payload)) {
    return null
  }

  for (const key of keys) {
    const value = payload[key]
    if (isPlainObject(value)) {
      return value
    }
  }

  return payload
}

export function normalizeCategory(rawCategory: unknown): Category | null {
  if (!isPlainObject(rawCategory)) {
    return null
  }

  const id = toText(
    rawCategory.id ??
      rawCategory.code ??
      rawCategory.category_id ??
      rawCategory.categoryId,
  )
  const name = toText(
    rawCategory.name ?? rawCategory.title ?? rawCategory.label,
  )

  if (!id || !name) {
    return null
  }

  const rawChildren = extractCollection(
    rawCategory.children ?? rawCategory.subcategories,
    ["children", "subcategories"],
  )
  const children = rawChildren
    ? rawChildren
        .map(normalizeCategory)
        .filter((child): child is Category => child !== null)
    : undefined

  return {
    id,
    name,
    icon: toText(rawCategory.icon),
    description: toText(rawCategory.description),
    active:
      toBoolean(
        rawCategory.active ??
          rawCategory.is_active ??
          rawCategory.isActive ??
          rawCategory.enabled,
      ) ?? true,
    parentId: toText(rawCategory.parentId ?? rawCategory.parent_id) ?? null,
    children: children && children.length > 0 ? children : undefined,
  }
}

export function normalizeBrand(rawBrand: unknown): Brand | null {
  if (!isPlainObject(rawBrand)) {
    return null
  }

  const id = toText(rawBrand.id ?? rawBrand.brand_id ?? rawBrand.brandId)
  const name = toText(rawBrand.name ?? rawBrand.title ?? rawBrand.label)

  if (!id || !name) {
    return null
  }

  return {
    id,
    name,
    logo: rewriteImageUrl(
      toText(rawBrand.logo ?? rawBrand.image ?? rawBrand.photo),
    ),
    active:
      toBoolean(
        rawBrand.active ??
          rawBrand.is_active ??
          rawBrand.isActive ??
          rawBrand.enabled,
      ) ?? true,
  }
}

function normalizeStoreOrderCustomer(
  rawCustomer: unknown,
): StoreOrderCustomer | null {
  if (!isPlainObject(rawCustomer)) {
    return null
  }

  return {
    name: toText(
      rawCustomer.name ?? rawCustomer.fullName ?? rawCustomer.customerName,
    ),
    email: toText(rawCustomer.email),
    phone: toText(rawCustomer.phone ?? rawCustomer.phoneNumber),
    address: toText(rawCustomer.address ?? rawCustomer.shippingAddress),
  }
}

function normalizeStoreOrderItem(rawItem: unknown): StoreOrderItem | null {
  if (!isPlainObject(rawItem)) {
    return null
  }

  const nestedProduct = isPlainObject(rawItem.product) ? rawItem.product : null
  const productId = toText(
    rawItem.productId ??
      rawItem.product_id ??
      rawItem.id ??
      nestedProduct?.id ??
      nestedProduct?.code,
  )
  const productName = toText(
    rawItem.productName ??
      rawItem.product_name ??
      rawItem.name ??
      nestedProduct?.name,
  )
  const productPrice = toNumber(
    rawItem.productPrice ??
      rawItem.product_price ??
      rawItem.price ??
      rawItem.salePrice ??
      rawItem.sale_price,
  )
  const quantity = toNumber(rawItem.quantity ?? rawItem.qty ?? rawItem.amount)

  if (
    !productId ||
    !productName ||
    productPrice === null ||
    quantity === null
  ) {
    return null
  }

  return {
    productId,
    productName,
    productPrice,
    quantity,
  }
}

export function normalizeStoreOrder(rawOrder: unknown): StoreOrder | null {
  if (!isPlainObject(rawOrder)) {
    return null
  }

  const id = toText(
    rawOrder.id ?? rawOrder.orderId ?? rawOrder.order_id ?? rawOrder.uuid,
  )
  if (!id) {
    return null
  }

  const orderId =
    toText(rawOrder.orderId ?? rawOrder.order_id ?? rawOrder.id) ?? id
  const rawItems = extractCollection(rawOrder, [
    "items",
    "orderItems",
    "lines",
    "details",
  ])
  const items = rawItems
    ? rawItems
        .map(normalizeStoreOrderItem)
        .filter((item): item is StoreOrderItem => item !== null)
    : []

  const customer = normalizeStoreOrderCustomer(
    rawOrder.customer ?? rawOrder.client ?? rawOrder.buyer,
  )
  const total = toNumber(rawOrder.total ?? rawOrder.amount ?? rawOrder.subtotal)

  return {
    id,
    orderId,
    code: toText(rawOrder.code ?? rawOrder.orderCode ?? rawOrder.order_code),
    customer,
    items,
    total,
    status: toText(rawOrder.status ?? rawOrder.state ?? rawOrder.orderStatus),
    createdAt: toText(
      rawOrder.createdAt ?? rawOrder.created_at ?? rawOrder.created,
    ),
    updatedAt: toText(
      rawOrder.updatedAt ?? rawOrder.updated_at ?? rawOrder.updated,
    ),
  }
}
