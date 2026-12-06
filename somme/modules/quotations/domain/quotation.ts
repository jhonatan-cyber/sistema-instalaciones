export type QuotationStatus = "activa" | "vencida" | "convertida"

export function assertValidQuotationStatus(status: unknown): status is QuotationStatus {
  return (
    typeof status === "string" &&
    ["activa", "vencida", "convertida"].includes(status)
  )
}

export function isValidQuotationStatus(status: unknown): boolean {
  return assertValidQuotationStatus(status)
}

export type QuotationItemInput = {
  productId: string | null
  productCatalogId: string | null
  productName: string | null
  quantity: number
  price: number
  subtotal: number
}

export type CreateQuotationInput = {
  date: string
  clientId: string | null
  clientName: string | null
  clientPhone: string | null
  sellerUserId: string
  items: QuotationItemInput[]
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
}

export function assertValidCreateQuotationInput(
  input: unknown,
): asserts input is CreateQuotationInput {
  if (!input || typeof input !== "object") {
    throw new QuotationDomainError("INVALID_INPUT", "Datos de cotización inválidos")
  }

  const data = input as Record<string, unknown>

  if (!data.date || typeof data.date !== "string") {
    throw new QuotationDomainError("INVALID_DATE", "La fecha es requerida")
  }

  if (!data.sellerUserId || typeof data.sellerUserId !== "string") {
    throw new QuotationDomainError("INVALID_SELLER", "El vendedor es requerido")
  }

  if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
    throw new QuotationDomainError("INVALID_ITEMS", "Los items son requeridos")
  }

  if (!data.validUntil || typeof data.validUntil !== "string") {
    throw new QuotationDomainError("INVALID_VALID_UNTIL", "La fecha de validez es requerida")
  }
}

export type UpdateQuotationInput = CreateQuotationInput & {
  status?: QuotationStatus
}

export class QuotationDomainError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "QuotationDomainError"
  }
}

export function isQuotationDomainError(error: unknown): error is QuotationDomainError {
  return error instanceof QuotationDomainError
}

export type QuotationMetadata = {
  convertedToSaleId: string | null
}

export function assertQuotationCanBeDeleted(
  input: unknown,
): asserts input is QuotationMetadata {
  const data = input as QuotationMetadata

  if (data.convertedToSaleId) {
    throw new QuotationDomainError(
      "ALREADY_CONVERTED",
      "No se puede eliminar una cotización que ya fue convertida a venta",
    )
  }
}

export function isQuotationConverted(quotation: { convertedToSaleId: string | null }): boolean {
  return !!quotation.convertedToSaleId
}
