/**
 * CashRecordDomainService - Pure domain logic for cash record operations
 * NO Prisma imports - framework-agnostic business rules
 */

export type CashRecordStatus = "open" | "closed"

/**
 * Determine if a cash record should be considered open or closed
 */
export function resolveCashRecordStatus(
  closedAt: Date | string | null | undefined,
  statusOverride?: string | null,
): CashRecordStatus {
  if (statusOverride === "closed" || Boolean(closedAt)) {
    return "closed"
  }
  return "open"
}

/**
 * Check if a cash record is currently open
 */
export function isCashRecordOpen(
  closedAt: Date | string | null | undefined,
  statusOverride?: string | null,
): boolean {
  return resolveCashRecordStatus(closedAt, statusOverride) === "open"
}

/**
 * Check if a cash record is currently closed
 */
export function isCashRecordClosed(
  closedAt: Date | string | null | undefined,
  statusOverride?: string | null,
): boolean {
  return resolveCashRecordStatus(closedAt, statusOverride) === "closed"
}

/**
 * Validate that a cash record can be closed
 */
export function canCloseCashRecord(input: {
  totalExpenses: number
  totalIncome: number
  closingAmount?: number | null
}): { canClose: boolean; reason?: string } {
  const expectedClosing = input.totalIncome - input.totalExpenses

  // Allow 1% tolerance for floating point arithmetic
  const tolerance = expectedClosing * 0.01

  if (
    input.closingAmount !== undefined &&
    input.closingAmount !== null &&
    Math.abs(input.closingAmount - expectedClosing) > tolerance
  ) {
    return {
      canClose: false,
      reason: `El monto de cierre (${input.closingAmount}) no coincide con el calculado (${expectedClosing})`,
    }
  }

  return { canClose: true }
}

/**
 * Calculate cash record balance
 */
export function calculateCashRecordBalance(income: number, expenses: number): number {
  return income - expenses
}

/**
 * Determine which income bucket a payment method belongs to
 */
export function getIncomeBucketField(
  paymentMethod: string,
): "cashIncome" | "qrIncome" | "cardIncome" | "transferIncome" {
  const normalized = paymentMethod.toLowerCase().trim()

  switch (normalized) {
    case "qr":
      return "qrIncome"
    case "tarjeta":
      return "cardIncome"
    case "transferencia":
      return "transferIncome"
    default:
      return "cashIncome"
  }
}

/**
 * Check if a branch already has an open cash record
 */
export function hasOpenRecordConflict(
  existingRecords: Array<{ branchId: string; status: string; closedAt?: Date | string | null }>,
  targetBranchId: string,
): boolean {
  return existingRecords.some(
    (record) =>
      record.branchId === targetBranchId &&
      record.status !== "closed" &&
      !record.closedAt,
  )
}