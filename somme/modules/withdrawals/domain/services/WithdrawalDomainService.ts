/**
 * WithdrawalDomainService - Pure domain logic for withdrawal operations
 * NO Prisma imports - framework-agnostic business rules
 */

import type { CreateWithdrawalInput, UpdateWithdrawalInput, WithdrawalStatus } from "../withdrawal"

/**
 * Validate withdrawal creation input
 */
export function validateWithdrawalInput(
  input: unknown,
): { valid: boolean; errors: Array<{ code: string; message: string }> } {
  const errors: Array<{ code: string; message: string }> = []

  if (!input || typeof input !== "object") {
    errors.push({ code: "INVALID_INPUT", message: "Datos inválidos" })
    return { valid: false, errors }
  }

  const data = input as Record<string, unknown>

  if (!data.products || !Array.isArray(data.products) || data.products.length === 0) {
    errors.push({ code: "INVALID_PRODUCTS", message: "Al menos un producto es requerido" })
  }

  if (!data.userId || typeof data.userId !== "string") {
    errors.push({ code: "INVALID_USER", message: "El usuario es requerido" })
  }

  if (!data.reason || typeof data.reason !== "string") {
    errors.push({ code: "INVALID_REASON", message: "La razón es requerida" })
  }

  if (!data.branchId || typeof data.branchId !== "string") {
    errors.push({ code: "INVALID_BRANCH", message: "La sucursal es requerida" })
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Calculate total quantity being withdrawn
 */
export function calculateTotalWithdrawalQuantity(
  products: Array<{ productId: string; quantity: number }>,
): number {
  return products.reduce((sum, p) => sum + Number(p.quantity ?? 0), 0)
}

/**
 * Check if withdrawal can be cancelled
 */
export function canCancelWithdrawal(status: WithdrawalStatus): boolean {
  return status === "pending"
}

/**
 * Check if withdrawal can be completed
 */
export function canCompleteWithdrawal(status: WithdrawalStatus): boolean {
  return status === "pending"
}

/**
 * Determine next status for withdrawal lifecycle
 */
export function getNextWithdrawalStatus(
  currentStatus: WithdrawalStatus,
  action: "complete" | "cancel",
): WithdrawalStatus | null {
  if (action === "cancel" && currentStatus === "pending") {
    return "cancelled"
  }

  if (action === "complete" && currentStatus === "pending") {
    return "completed"
  }

  return null
}

/**
 * Validate withdrawal products have valid quantities
 */
export function validateWithdrawalQuantities(
  products: Array<{ quantity: number }>,
): { valid: boolean; error?: string } {
  for (const product of products) {
    if (Number(product.quantity ?? 0) <= 0) {
      return { valid: false, error: "Todas las cantidades deben ser mayores a 0" }
    }
  }

  return { valid: true }
}

/**
 * Check if user can perform action on withdrawal
 */
export function canUserModifyWithdrawal(
  withdrawal: { userId: string; status: WithdrawalStatus },
  currentUserId: string,
  isAdmin: boolean,
): boolean {
  if (isAdmin) return true

  if (withdrawal.status !== "pending") {
    return false
  }

  return withdrawal.userId === currentUserId
}