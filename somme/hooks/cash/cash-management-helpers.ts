import type { CashRecord } from "@/lib/types"

export interface CashStats {
  totalRecords: number
  totalIncome: number
  totalExpense: number
  balance: number
  openCashes: number
  closedCashes: number
  totalSales: number
  totalCancelledSales: number
  totalExpenseRecords: number
}

interface PaymentMethodMetadata {
  count?: number
}

interface CashRecordMetadata {
  paymentMethods?: Record<string, PaymentMethodMetadata>
  cancelledSales?: { count?: number }
  expenseRecords?: { count?: number }
}

export function paginateCashRecords(
  cashRecords: CashRecord[],
  currentPage: number,
  itemsPerPage: number,
) {
  return cashRecords.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  )
}

export function calculateCashStats(cashRecords: CashRecord[]): CashStats {
  // Todos los campos de cashRecord (cashIncome, qrIncome, cardIncome,
  // transferIncome, cashExpenses) ya vienen calculados desde el ledger
  // CashMovement por el repositorio. La fuente de verdad es el ledger.
  const totalRecords = cashRecords.length
  const totalIncome = cashRecords.reduce((sum, record) => {
    return (
      sum +
      (record.cashIncome || 0) +
      (record.qrIncome || 0) +
      (record.cardIncome || 0) +
      (record.transferIncome || 0)
    )
  }, 0)
  const totalExpense = cashRecords.reduce(
    (sum, record) => sum + record.cashExpenses,
    0,
  )
  const balance = totalIncome - totalExpense
  const openCashes = cashRecords.filter((record) => !record.closedAt).length
  const closedCashes = cashRecords.filter((record) => !!record.closedAt).length

  let totalSales = 0
  let totalCancelledSales = 0
  let totalExpenseRecords = 0

  cashRecords.forEach((record) => {
    const metadata = record.metadata as CashRecordMetadata | null | undefined
    if (!metadata) {
      return
    }

    if (metadata.paymentMethods) {
      Object.values(metadata.paymentMethods).forEach((method) => {
        totalSales += method.count ?? 0
      })
    }

    totalCancelledSales += metadata.cancelledSales?.count ?? 0
    totalExpenseRecords += metadata.expenseRecords?.count ?? 0
  })

  return {
    totalRecords,
    totalIncome,
    totalExpense,
    balance,
    openCashes,
    closedCashes,
    totalSales,
    totalCancelledSales,
    totalExpenseRecords,
  }
}

export function getCashEmptyMessage(filters: {
  search: string
  branchFilter: string
  selectedDates: Date[]
  monthFilter?: string
}) {
  return filters.search ||
    filters.branchFilter !== "all" ||
    filters.selectedDates.length > 0 ||
    (filters.monthFilter && filters.monthFilter !== "all")
    ? "No se encontraron registros con los filtros aplicados"
    : "No hay registros de caja"
}
