import { isCashRecordClosed } from "./cash-record-state"
import { CashDomainError } from "./errors"
import {
  allocateSalePayments,
  type SalePaymentInput,
} from "./cash-income"
import { summarizeCashMovements } from "./cash-ledger"

export interface CloseCashRecordInput {
  cashRecordId: string
  finalCashCount?: number | null
  notes?: string | null
  discrepancies?: unknown[]
  closedByUserId: string
  closedByLabel: string
}

export interface CashRecordForClosure {
  id: string
  date: Date
  openingBalance: number
  cashIncome: number
  qrIncome: number
  cardIncome: number
  transferIncome: number
  cashExpenses: number
  notes?: string | null
  status: string
  branchId?: string | null
  metadata?: unknown
}

export interface SaleForClosure {
  status: string
  paymentMethod?: string | null
  payments?: SalePaymentInput[] | null
  total: number
}

export interface ExpenseForClosure {
  amount: number
}

export interface PurchaseForClosure {
  total: number
}

export function assertValidCloseCashRecordInput(input: CloseCashRecordInput) {
  if (input.finalCashCount === undefined || input.finalCashCount === null) {
    throw new CashDomainError("Monto final es requerido")
  }
}

export function assertCashRecordCanBeClosed(cashRecord: CashRecordForClosure | null) {
  if (!cashRecord) {
    throw new CashDomainError("Registro de caja no encontrado", 404)
  }

  if (isCashRecordClosed(cashRecord)) {
    throw new CashDomainError("Esta caja ya está cerrada")
  }

  return cashRecord
}

export interface CashClosureLedger {
  hasLedgerMovements: boolean
  paymentTotals: Record<string, number>
  totalIncome: number
  totalOutgoing: number
  expectedBalance: number
  cashIncome: number
  qrIncome: number
  cardIncome: number
  transferIncome: number
}

export function calculateCashClosureReconciliation(input: {
  cashRecord: CashRecordForClosure
  sales: SaleForClosure[]
  expenses: ExpenseForClosure[]
  purchases: PurchaseForClosure[]
  finalCashCount: number
  discrepancies?: unknown[]
  ledger?: CashClosureLedger | null
}) {
  const completedSales = input.sales.filter((sale) => sale.status === "completada")
  const cancelledSales = input.sales.filter((sale) => sale.status === "cancelada")
  const paymentTotals = completedSales.reduce((acc, sale) => {
    for (const [method, amount] of Object.entries(allocateSalePayments(sale))) {
      acc[method] = (acc[method] || 0) + amount
    }
    return acc
  }, {} as Record<string, number>)
  const paymentCounts = completedSales.reduce((acc, sale) => {
    for (const method of Object.keys(allocateSalePayments(sale))) {
      acc[method] = (acc[method] || 0) + 1
    }
    return acc
  }, {} as Record<string, number>)

  const totalExpenses = input.expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const totalPurchases = input.purchases.reduce((sum, purchase) => sum + purchase.total, 0)
  const totalCancelled = cancelledSales.reduce((sum, sale) => sum + sale.total, 0)

  // El ledger es la fuente única cuando existen movimientos publicados; si no,
  // caemos al cálculo legacy por compatibilidad con cajas anteriores.
  const usesLedger = input.ledger !== undefined && input.ledger !== null && input.ledger.hasLedgerMovements
  const salesIncome = Object.values(paymentTotals).reduce((sum, amount) => sum + amount, 0)
  const totalIncome = usesLedger ? input.ledger!.totalIncome : salesIncome
  const expectedBalance = usesLedger
    ? input.ledger!.expectedBalance
    : input.cashRecord.openingBalance + totalIncome - totalExpenses - totalPurchases
  const cashSales = usesLedger ? input.ledger!.cashIncome : (paymentTotals.efectivo || 0)
  const usedPaymentTotals = usesLedger ? input.ledger!.paymentTotals : paymentTotals
  const expectedCash = usesLedger
    ? input.cashRecord.openingBalance + cashSales - input.ledger!.totalOutgoing
    : input.cashRecord.openingBalance +
      cashSales -
      totalExpenses -
      totalPurchases
  const cashDiscrepancy = input.finalCashCount - expectedCash
  const totalDiscrepancy = input.finalCashCount - expectedBalance
  const totalOutgoing = usesLedger
    ? input.ledger!.totalOutgoing
    : totalExpenses + totalPurchases

  return {
    salesCount: completedSales.length,
    cancelledCount: cancelledSales.length,
    expensesCount: input.expenses.length,
    purchasesCount: input.purchases.length,
    paymentTotals: usedPaymentTotals,
    paymentCounts,
    totalIncome,
    totalExpenses,
    totalPurchases,
    totalCancelled,
    totalOutgoing,
    expectedCash,
    expectedBalance,
    finalCashCount: input.finalCashCount,
    cashDiscrepancy,
    absoluteCashDiscrepancy: Math.abs(cashDiscrepancy),
    hasCashDiscrepancy: Math.abs(cashDiscrepancy) > 0.01,
    totalDiscrepancy,
    discrepancies: input.discrepancies ?? [],
  }
}

export function getCashRecordDayRange(
  cashRecord: CashRecordForClosure,
  end: Date = new Date(),
) {
  const recordDate = new Date(cashRecord.date).toISOString().split("T")[0]

  return {
    start: new Date(`${recordDate}T00:00:00.000Z`),
    end,
  }
}
