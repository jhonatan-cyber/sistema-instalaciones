/**
 * QuotationDomainService - Pure domain logic for quotation operations
 * NO Prisma imports - framework-agnostic business rules
 */

import type { QuotationStatus, QuotationItemInput, CreateQuotationInput } from "../quotation"

/**
 * Check if quotation is still active
 */
export function isQuotationActive(quotation: { status: QuotationStatus }): boolean {
  return quotation.status === "activa"
}

/**
 * Check if quotation has expired
 */
export function isQuotationExpired(validUntil: string | Date): boolean {
  const expiry = new Date(validUntil)
  return expiry < new Date()
}

/**
 * Determine if quotation should be marked as expired
 */
export function shouldMarkQuotationExpired(input: {
  status: QuotationStatus
  validUntil: string | Date
}): boolean {
  if (input.status !== "activa") return false
  return isQuotationExpired(input.validUntil)
}

/**
 * Validate quotation items
 */
export function validateQuotationItems(
  items: QuotationItemInput[] | null | undefined,
): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!items || !Array.isArray(items) || items.length === 0) {
    errors.push("La cotización debe tener al menos un producto")
    return { valid: false, errors }
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (!item.productId && !item.productCatalogId) {
      errors.push(`Item ${i + 1}: debe tener productId o productCatalogId`)
    }
    if (Number(item.quantity ?? 0) <= 0) {
      errors.push(`Item ${i + 1}: cantidad debe ser mayor a 0`)
    }
    if (Number(item.price ?? 0) < 0) {
      errors.push(`Item ${i + 1}: precio no puede ser negativo`)
    }
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Calculate quotation subtotal
 */
export function calculateQuotationSubtotal(items: QuotationItemInput[]): number {
  return items.reduce((sum, item) => {
    return sum + Number(item.quantity ?? 0) * Number(item.price ?? 0)
  }, 0)
}

/**
 * Calculate quotation total
 */
export function calculateQuotationTotal(input: {
  subtotal: number
  tax: number
  discount: number
  installationCost: number
  iva: number
}): number {
  return (
    Number(input.subtotal) +
    Number(input.tax) -
    Number(input.discount) +
    Number(input.installationCost) +
    Number(input.iva)
  )
}

/**
 * Check if quotation can be converted to sale
 */
export function canConvertToSale(quotation: {
  status: QuotationStatus
  validUntil: string | Date
}): { canConvert: boolean; reason?: string } {
  if (quotation.status === "convertida") {
    return { canConvert: false, reason: "La cotización ya fue convertida" }
  }

  if (quotation.status === "vencida") {
    return { canConvert: false, reason: "La cotización está vencida" }
  }

  if (isQuotationExpired(quotation.validUntil)) {
    return { canConvert: false, reason: "La cotización está vencida" }
  }

  return { canConvert: true }
}

/**
 * Validate quotation creation input
 */
export function validateCreateQuotationInput(
  input: Partial<CreateQuotationInput>,
): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!input.date) {
    errors.push("La fecha es requerida")
  }

  if (!input.sellerUserId) {
    errors.push("El vendedor es requerido")
  }

  if (!input.items || !Array.isArray(input.items) || input.items.length === 0) {
    errors.push("Los items son requeridos")
  }

  if (!input.validUntil) {
    errors.push("La fecha de validez es requerida")
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Determine quotation status based on dates
 */
export function determineQuotationStatus(
  currentStatus: QuotationStatus,
  validUntil: string | Date,
): QuotationStatus {
  if (currentStatus !== "activa") return currentStatus

  if (isQuotationExpired(validUntil)) {
    return "vencida"
  }

  return "activa"
}