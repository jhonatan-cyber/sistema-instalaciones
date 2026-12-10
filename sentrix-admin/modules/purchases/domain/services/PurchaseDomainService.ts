/**
 * PurchaseDomainService - Pure domain logic for purchase operations
 * NO Prisma imports - framework-agnostic business rules
 */

import type { CreatePurchaseItemInput, CreatePurchaseInput } from "../create-purchase"

/**
 * Validate purchase items and return errors
 */
export function validatePurchaseItems(
  items: CreatePurchaseItemInput[] | null | undefined,
): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!items || !Array.isArray(items) || items.length === 0) {
    errors.push("Debe agregar al menos un producto")
    return { valid: false, errors }
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (!item.productId) {
      errors.push(`Item ${i + 1}: producto requerido`)
    }
    if (Number(item.quantity ?? 0) <= 0) {
      errors.push(`Item ${i + 1}: cantidad debe ser mayor a 0`)
    }
    if (Number(item.price ?? 0) < 0) {
      errors.push(`Item ${i + 1}: precio no puede ser negativo`)
    }
    const calculatedSubtotal = Number(item.quantity) * Number(item.price)
    if (Math.abs(calculatedSubtotal - Number(item.subtotal)) > 0.01) {
      errors.push(`Item ${i + 1}: subtotal no coincide con cantidad * precio`)
    }
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Calculate purchase subtotal from items
 */
export function calculatePurchaseSubtotal(
  items: Array<{ quantity: number; price: number }>,
): number {
  return items.reduce((sum, item) => {
    return sum + Number(item.quantity ?? 0) * Number(item.price ?? 0)
  }, 0)
}

/**
 * Calculate purchase total including tax
 */
export function calculatePurchaseTotal(input: {
  subtotal: number
  tax?: number | null
}): number {
  const sub = Number(input.subtotal ?? 0)
  const tax = Number(input.tax ?? 0)
  return sub + tax
}

/**
 * Check if a UUID-like string is valid format
 */
export function isValidUuid(value: string | null | undefined): boolean {
  if (!value || typeof value !== "string") return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

/**
 * Determine if purchase status allows editing
 */
export function canEditPurchaseStatus(status?: string | null): boolean {
  return status !== "cancelada"
}

/**
 * Calculate remaining payment for a purchase
 */
export function calculatePurchaseRemainingAmount(input: {
  total: number
  paidAmount: number
}): number {
  return Math.max(0, Number(input.total) - Number(input.paidAmount))
}

/**
 * Validate purchase input for creation
 */
export function validateCreatePurchaseInput(
  input: Partial<CreatePurchaseInput>,
): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!input.supplierId) {
    errors.push("Debe seleccionar un proveedor")
  }

  if (!input.buyerUserId) {
    errors.push("Debe seleccionar un comprador")
  }

  if (!input.branchId) {
    errors.push("Debe seleccionar una sucursal")
  }

  if (!input.items || !Array.isArray(input.items) || input.items.length === 0) {
    errors.push("Debe agregar al menos un producto")
  }

  if (Number(input.total ?? 0) <= 0) {
    errors.push("El total debe ser mayor a 0")
  }

  return { valid: errors.length === 0, errors }
}