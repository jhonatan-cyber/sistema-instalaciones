/**
 * StorefrontOrderMapper - Infrastructure mapper for storefront orders
 * Migrated from lib/storefront/orders.ts
 */
import { z } from "zod"
import type { Prisma } from "@prisma/client"

export interface StorefrontOrderCustomerDto {
  name: string
  email: string
  phone: string | null
  address: string | null
}

export interface StorefrontVoucherImageDto {
  fileName: string
  mimeType: string
  size: number
  dataBase64: string
}

export interface StorefrontOrderItemInput {
  productId: string
  quantity: number
}

export interface StorefrontOrderItemDto {
  id: string
  productId: string | null
  productCode: string
  productName: string
  productPhoto: string | null
  imageUrl: string | null
  productPrice: number
  quantity: number
  subtotal: number
  createdAt: string
}

export interface StorefrontOrderDto {
  id: string
  code?: string
  customer: StorefrontOrderCustomerDto
  items: StorefrontOrderItemDto[]
  subtotal: number
  tax: number
  discount: number
  total: number
  status: string
  deliveryMethod: string
  paymentMethod: string
  paymentStatus: string
  paymentReference: string | null
  paymentQrImageUrl: string | null
  paymentQrExpiresAt: string | null
  paidAt: string | null
  notes: string | null
  paymentNotes: string | null
  source: string
  createdAt: string
  updatedAt: string
}

export type StorefrontOrderSource = Prisma.StoreOrderGetPayload<{
  include: {
    items: true
    payments: true
  }
}>

const storefrontOrderCustomerSchema = z.object({
  name: z.string().trim().min(1, "El nombre del cliente es requerido"),
  email: z.string().trim().email("El email del cliente es inválido").nullable().optional(),
  phone: z.string().trim().nullable().optional(),
  address: z.string().trim().nullable().optional(),
})

const storefrontVoucherImageSchema = z.object({
  fileName: z.string().trim().min(1, "Nombre de archivo de voucher inválido"),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"], {
    message: "El voucher debe ser JPG, PNG o WEBP",
  }),
  size: z.number().int().positive("Tamaño del voucher inválido").max(5 * 1024 * 1024, "El voucher supera 5 MB"),
  dataBase64: z
    .string()
    .trim()
    .min(1, "El contenido del voucher es inválido")
    .max(7_000_000, "El voucher supera 5 MB"),
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function readText(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function normalizeOrderItems(rawItems: unknown): StorefrontOrderItemInput[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error("La orden debe incluir al menos un producto")
  }

  const aggregated = new Map<string, number>()

  for (const [index, rawItem] of rawItems.entries()) {
    const itemSource = isRecord(rawItem) ? rawItem : {}
    const productId = readText(
      itemSource.productId ??
        itemSource.product_id ??
        itemSource.id ??
        itemSource.productID,
    )
    const quantity = readNumber(itemSource.quantity ?? itemSource.qty)

    if (!productId) {
      throw new Error(`El producto en la posición ${index + 1} no es válido`)
    }

    if (quantity === null || !Number.isInteger(quantity) || quantity <= 0) {
      throw new Error(
        `La cantidad del producto ${productId} debe ser un número entero mayor a cero`,
      )
    }

    aggregated.set(productId, (aggregated.get(productId) ?? 0) + quantity)
  }

  return Array.from(aggregated.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }))
}

function resolveImageUrl(photo: string | null | undefined, baseUrl: string): string | null {
  if (!photo) return null
  if (photo.startsWith("http")) return photo
  const normalizedBase = baseUrl.replace(/\/$/, "")
  return `${normalizedBase}/${photo.replace(/^\//, "")}`
}

export function normalizeStorefrontOrderCustomer(body: unknown): StorefrontOrderCustomerDto {
  const source = isRecord(body) ? body : {}
  const customerSource = isRecord(source.customer) ? source.customer : source

  const parsed = storefrontOrderCustomerSchema.safeParse({
    name: readText(
      customerSource.name ??
        customerSource.fullName ??
        customerSource.customerName,
    ),
    email: readText(
      customerSource.email ??
        customerSource.customerEmail ??
        customerSource.mail,
    ),
    phone: readText(
      customerSource.phone ??
        customerSource.customerPhone ??
        customerSource.telephone,
    ),
    address: readText(
      customerSource.address ??
        customerSource.customerAddress ??
        customerSource.shippingAddress,
    ),
  })

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Cliente inválido")
  }

  return {
    name: parsed.data.name,
    email: parsed.data.email ?? "",
    phone: parsed.data.phone ?? null,
    address: parsed.data.address ?? null,
  }
}

export function normalizeStorefrontOrderPayload(body: unknown): {
  idempotencyKey: string | null
  customer: StorefrontOrderCustomerDto
  items: StorefrontOrderItemInput[]
  tax: number
  discount: number
  notes: string | null
  deliveryMethod: string
  paymentMethod: string
  voucherImage: StorefrontVoucherImageDto | null
} {
  const source = isRecord(body) ? body : {}
  const customer = normalizeStorefrontOrderCustomer(source)
  const items = normalizeOrderItems(source.items)
  // Storefront clients are never authoritative for financial adjustments.
  // Shipping and promotions must be configured and calculated server-side.
  const tax = 0
  const discount = 0
  const idempotencyKey = readText(source.idempotencyKey)
  const notes = readText(source.notes)
  const deliveryMethod = readText(source.deliveryMethod) ?? "pickup"
  const paymentMethod = readText(source.paymentMethod) ?? "qr"
  let voucherImage: StorefrontVoucherImageDto | null = null

  if (source.voucherImage !== undefined && source.voucherImage !== null) {
    const parsedVoucher = storefrontVoucherImageSchema.safeParse(source.voucherImage)
    if (!parsedVoucher.success) {
      throw new Error(parsedVoucher.error.issues[0]?.message ?? "Voucher inválido")
    }
    voucherImage = parsedVoucher.data
  }

  return {
    idempotencyKey,
    customer,
    items,
    tax,
    discount,
    notes,
    deliveryMethod,
    paymentMethod,
    voucherImage,
  }
}

export function mapStorefrontOrderItem(
  item: StorefrontOrderSource["items"][number],
  baseUrl: string,
): StorefrontOrderItemDto {
  return {
    id: item.id,
    productId: item.productId,
    productCode: item.productCode,
    productName: item.productName,
    productPhoto: item.productPhoto ?? null,
    imageUrl: resolveImageUrl(item.productPhoto, baseUrl),
    productPrice: Number(item.productPrice),
    quantity: item.quantity,
    subtotal: Number(item.subtotal),
    createdAt: item.createdAt.toISOString(),
  }
}

export function mapStorefrontOrder(
  order: StorefrontOrderSource,
  baseUrl: string,
): StorefrontOrderDto {
  const latestPayment = order.payments
    .slice()
    .sort(
      (left, right) =>
        right.createdAt.getTime() - left.createdAt.getTime(),
    )[0] ?? null

  return {
    id: order.id,
    code: (order as StorefrontOrderSource & { code?: string }).code ?? undefined,
    customer: {
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone ?? null,
      address: order.customerAddress ?? null,
    },
    items: order.items
      .slice()
      .sort(
        (left, right) =>
          left.createdAt.getTime() - right.createdAt.getTime(),
      )
      .map((item) => mapStorefrontOrderItem(item, baseUrl)),
    subtotal: Number(order.subtotal),
    tax: Number(order.tax),
    discount: Number(order.discount),
    total: Number(order.total),
    status: order.status,
    deliveryMethod: order.deliveryMethod,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paymentReference: order.paymentReference ?? latestPayment?.providerReference ?? null,
    paymentQrImageUrl: order.paymentQrImageUrl ?? latestPayment?.qrImageUrl ?? null,
    paymentQrExpiresAt: order.paymentQrExpiresAt?.toISOString() ?? latestPayment?.qrExpiresAt?.toISOString() ?? null,
    paidAt: order.paidAt?.toISOString() ?? latestPayment?.paidAt?.toISOString() ?? null,
    notes: order.notes ?? null,
    paymentNotes: order.paymentNotes ?? null,
    source: order.source,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  }
}
