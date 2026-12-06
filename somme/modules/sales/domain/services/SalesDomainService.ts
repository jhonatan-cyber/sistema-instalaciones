/**
 * SalesDomainService - Pure domain logic for sales operations
 * NO Prisma imports - framework-agnostic business rules
 */

import type { CreateSaleItemInput } from "../create-sale"

/**
 * Validates sale items and returns any validation errors
 */
export function validateSaleItems(
  items: CreateSaleItemInput[] | null | undefined,
): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!items || !Array.isArray(items) || items.length === 0) {
    errors.push("La venta debe tener al menos un producto")
    return { valid: false, errors }
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (!item.productId) {
      errors.push(`Item ${i + 1}: producto requerido`)
    }
    const quantity = Number(item.quantity ?? 0)
    if (quantity <= 0) {
      errors.push(`Item ${i + 1}: cantidad debe ser mayor a 0`)
    }
    const price = Number(item.price ?? 0)
    if (price < 0) {
      errors.push(`Item ${i + 1}: precio no puede ser negativo`)
    }
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Calculate sale subtotal from items
 */
export function calculateSaleSubtotal(
  items: Array<{ quantity?: number | string | null; price?: number | string | null }>,
): number {
  return items.reduce((sum, item) => {
    const quantity = Number(item.quantity ?? 0)
    const price = Number(item.price ?? 0)
    return sum + quantity * price
  }, 0)
}

/**
 * Calculate sale total including tax and discount
 */
export function calculateSaleTotal(input: {
  subtotal: number
  tax?: number | null
  discount?: number | null
}): number {
  const subtotal = Number(input.subtotal ?? 0)
  const tax = Number(input.tax ?? 0)
  const discount = Number(input.discount ?? 0)
  return subtotal + tax - discount
}

/**
 * Determine initial installation status based on sale parameters
 */
export function resolveInitialInstallationStatus(input: {
  installerId?: string | null
  installationCost?: number | null
  installationDetails?: string | null
}): "pendiente" | "sin_instalacion" {
  if (
    (input.installerId && input.installerId !== "none") ||
    (input.installationCost && Number(input.installationCost) > 0) ||
    input.installationDetails
  ) {
    return "pendiente"
  }
  return "sin_instalacion"
}

/**
 * Check if a sale requires installation
 */
export function saleRequiresInstallation(input: {
  installerId?: string | null
  installationCost?: number | null
}): boolean {
  return (
    Boolean(input.installerId && input.installerId !== "none") ||
    (Number(input.installationCost ?? 0) > 0)
  )
}

/**
 * Calculate refund impact on sale metadata
 */
export function calculateRefundImpact(
  currentTotal: number,
  refundAmount: number,
): { newTotal: number; refundPercentage: number } {
  const refund = Number(refundAmount)
  const total = Number(currentTotal)
  return {
    newTotal: Math.max(0, total - refund),
    refundPercentage: total > 0 ? (refund / total) * 100 : 0,
  }
}

/**
 * Check if sale can be refunded based on payment method and time
 */
export function canRefundSale(input: {
  paymentMethod?: string | null
  saleDate?: Date | string | null
  allowNonCashRefunds?: boolean
}): { canRefund: boolean; reason?: string } {
  const normalizedMethod = (input.paymentMethod ?? "").toLowerCase().trim()

  // Cash refunds are always allowed
  if (normalizedMethod === "efectivo") {
    return { canRefund: true }
  }

  // Non-cash refunds depend on configuration
  if (!input.allowNonCashRefunds) {
    return {
      canRefund: false,
      reason: "Las devoluciones solo están permitidas para ventas en efectivo",
    }
  }

  return { canRefund: true }
}