




export type CashRecordStatus = "open" | "closed"




export function resolveCashRecordStatus(
  closedAt: Date | string | null | undefined,
  statusOverride?: string | null,
): CashRecordStatus {
  if (statusOverride === "closed" || Boolean(closedAt)) {
    return "closed"
  }
  return "open"
}




export function isCashRecordOpen(
  closedAt: Date | string | null | undefined,
  statusOverride?: string | null,
): boolean {
  return resolveCashRecordStatus(closedAt, statusOverride) === "open"
}




export function isCashRecordClosed(
  closedAt: Date | string | null | undefined,
  statusOverride?: string | null,
): boolean {
  return resolveCashRecordStatus(closedAt, statusOverride) === "closed"
}




export function canCloseCashRecord(input: {
  totalExpenses: number
  totalIncome: number
  closingAmount?: number | null
}): { canClose: boolean; reason?: string } {
  const expectedClosing = input.totalIncome - input.totalExpenses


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




export function calculateCashRecordBalance(income: number, expenses: number): number {
  return income - expenses
}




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