import { calculateCashOnHand, summarizeCashRecordFinancials } from "./cash-ledger"
import type { CashMovementForBalance } from "./cash-ledger"
import { isCashRecordClosed } from "./cash-record-state"
import { CashDomainError } from "./errors"

export interface CreateCashWithdrawalInput {
  cashRecordId: string
  idempotencyKey: string
  userId: string
  branchId: string
  amount: number
  reason: string
  notes?: string | null
}

export interface CashRecordForWithdrawal {
  id: string
  status: string
  closedAt?: Date | null
  openingBalance: number
  cashIncome?: number | null
  qrIncome?: number | null
  cardIncome?: number | null
  transferIncome?: number | null
  cashExpenses?: number | null
  movements: CashMovementForBalance[]
}

export function assertValidCashWithdrawalInput(input: CreateCashWithdrawalInput) {
  if (
    typeof input.cashRecordId !== "string" ||
    !input.cashRecordId.trim() ||
    typeof input.userId !== "string" ||
    !input.userId.trim() ||
    typeof input.branchId !== "string" ||
    !input.branchId.trim()
  ) {
    throw new CashDomainError("Registro de caja, usuario y sucursal son requeridos")
  }
  if (
    typeof input.idempotencyKey !== "string" ||
    !input.idempotencyKey.trim() ||
    input.idempotencyKey.length > 128
  ) {
    throw new CashDomainError("Clave de retiro inválida")
  }
  if (
    !Number.isFinite(input.amount) ||
    input.amount <= 0 ||
    Math.round(input.amount * 100) / 100 !== input.amount
  ) {
    throw new CashDomainError("Monto de retiro inválido")
  }
  if (typeof input.reason !== "string" || !input.reason.trim() || input.reason.trim().length > 160) {
    throw new CashDomainError("El motivo del retiro es requerido")
  }
  if (input.notes != null && (typeof input.notes !== "string" || input.notes.length > 500)) {
    throw new CashDomainError("Las notas del retiro son inválidas")
  }
}

export function calculateCashWithdrawalAvailableBalance(cashRecord: CashRecordForWithdrawal) {
  const openingBalance = Number(cashRecord.openingBalance)
  const financials = summarizeCashRecordFinancials(openingBalance, cashRecord.movements, {
    cashIncome: Number(cashRecord.cashIncome || 0),
    qrIncome: Number(cashRecord.qrIncome || 0),
    cardIncome: Number(cashRecord.cardIncome || 0),
    transferIncome: Number(cashRecord.transferIncome || 0),
    cashExpenses: Number(cashRecord.cashExpenses || 0),
  })

  return Math.max(0, calculateCashOnHand(openingBalance, financials.cashIncome, financials.totalOutgoing))
}

export function assertCashRecordCanBeWithdrawn(
  cashRecord: CashRecordForWithdrawal | null,
  amount: number,
) {
  if (!cashRecord) {
    throw new CashDomainError("Registro de caja no encontrado", 404)
  }
  if (isCashRecordClosed(cashRecord)) {
    throw new CashDomainError("La caja debe estar abierta para registrar un retiro", 409)
  }

  const availableBalance = calculateCashWithdrawalAvailableBalance(cashRecord)
  if (amount > availableBalance + 0.000001) {
    throw new CashDomainError("El retiro supera el efectivo disponible", 409)
  }

  return { cashRecord, availableBalance }
}