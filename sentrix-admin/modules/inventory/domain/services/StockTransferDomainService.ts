/**
 * StockTransferDomainService - Pure domain logic for stock transfer operations
 * NO Prisma imports - framework-agnostic business rules
 */

import type { TransferItemInput } from "../stock-transfer"

export interface TransferItemValidation {
  catalogProductId: string
  quantity: number
  availableStock: number
}

export interface TransferValidationResult {
  valid: boolean
  errors: string[]
  items: TransferItemValidation[]
}

/**
 * Validates that all transfer items have sufficient stock
 * Returns detailed validation result with per-item information
 */
export function validateTransferItemAvailability(
  items: TransferItemInput[],
  getAvailableStock: (catalogProductId: string, branchId: string) => number,
  fromBranchId: string,
): TransferValidationResult {
  const errors: string[] = []
  const validatedItems: TransferItemValidation[] = []

  for (const item of items) {
    const available = getAvailableStock(item.catalogProductId, fromBranchId)
    validatedItems.push({
      catalogProductId: item.catalogProductId,
      quantity: item.quantity,
      availableStock: available,
    })

    if (item.quantity > available) {
      errors.push(
        `Stock insuficiente para ${item.catalogProductId}: solicitado ${item.quantity}, disponible ${available}`,
      )
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    items: validatedItems,
  }
}

/**
 * Calculate stock deltas for a transfer
 * Returns negative deltas for source branch, positive for destination
 */
export function calculateTransferDeltas(
  items: TransferItemInput[],
): Map<string, { catalogProductId: string; delta: number }> {
  const deltas = new Map<string, { catalogProductId: string; delta: number }>()

  for (const item of items) {
    const existing = deltas.get(item.catalogProductId)
    if (existing) {
      existing.delta += item.quantity
    } else {
      deltas.set(item.catalogProductId, {
        catalogProductId: item.catalogProductId,
        delta: item.quantity,
      })
    }
  }

  return deltas
}

/**
 * Check if a transfer can be executed between two branches
 */
export function canExecuteTransferBetween(
  fromBranchId: string,
  toBranchId: string,
): boolean {
  return fromBranchId !== toBranchId
}

/**
 * Generate transfer description for audit/reporting
 */
export function generateTransferDescription(
  itemCount: number,
  fromBranchName: string,
  toBranchName: string,
): string {
  return `Transferencia de ${itemCount} producto(s) desde ${fromBranchName} hacia ${toBranchName}`
}

/**
 * Calculate total transfer value based on product prices
 */
export function calculateTransferValue(
  items: Array<{ catalogProductId: string; quantity: number; unitPrice: number }>,
): number {
  return items.reduce((total, item) => {
    return total + item.quantity * item.unitPrice
  }, 0)
}