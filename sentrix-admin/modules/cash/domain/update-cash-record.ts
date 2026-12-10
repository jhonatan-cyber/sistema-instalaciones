import { CashDomainError } from "./errors"

export interface UpdateCashRecordInput {
  id?: string | null
  date?: string | null
  openingBalance?: number | string | null
  notes?: string | null
}

export function assertValidUpdateCashRecordInput(input: UpdateCashRecordInput) {
  if (!input.id) {
    throw new CashDomainError("Missing cash record id")
  }

  if (
    input.date === undefined &&
    input.openingBalance === undefined &&
    input.notes === undefined
  ) {
    throw new CashDomainError("No fields to update")
  }

  if (input.date !== undefined && input.date !== null && !isIsoDate(input.date)) {
    throw new CashDomainError("Invalid date format")
  }

  if (
    input.openingBalance !== undefined &&
    input.openingBalance !== null &&
    Number.isNaN(Number(input.openingBalance))
  ) {
    throw new CashDomainError("Invalid opening balance")
  }
}

export function parseUpdateCashRecordDate(date: string) {
  const [year, month, day] = date.split("-").map(Number)
  return new Date(
    `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T12:00:00.000Z`,
  )
}

export function formatCashRecordDate(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getUTCDate()).padStart(2, "0")}`
}

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}
