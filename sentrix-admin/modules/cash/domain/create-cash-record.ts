import { CashDomainError } from "./errors"

export interface CreateCashRecordInput {
  date?: string | null
  openingBalance?: number | string | null
  cashIncome?: number | string | null
  cashExpenses?: number | string | null
  closingBalance?: number | string | null
  notes?: string | null
  userId?: string | null
  branchId?: string | null
  status?: string | null
}

export function assertValidCreateCashRecordInput(input: CreateCashRecordInput) {
  if (!input.date || input.openingBalance === undefined || input.openingBalance === null || !input.userId) {
    throw new CashDomainError("Missing required fields")
  }

  if (!isUuidLike(input.userId)) {
    throw new CashDomainError("Invalid userId format")
  }

  if (
    hasUsableBranchId(input.branchId) &&
    (!input.branchId || !isUuidLike(input.branchId))
  ) {
    throw new CashDomainError("Invalid branchId format")
  }
}

export function hasUsableBranchId(branchId?: string | null) {
  return Boolean(branchId && branchId !== "none" && branchId !== "null")
}

export function buildCashCode(branchId?: string | null, now: number = Date.now()) {
  const branchCode = branchId ? branchId.substring(0, 3).toUpperCase() : "CAJA"
  const timestamp = now.toString().slice(-4)
  return `${branchCode}-${timestamp}`
}

export function parseCashRecordDate(date: string) {
  const [year, month, day] = date.split("-").map(Number)
  return new Date(year, month - 1, day, 12, 0, 0)
}

function isUuidLike(value: string) {
  return typeof value === "string" && value.length === 36
}
