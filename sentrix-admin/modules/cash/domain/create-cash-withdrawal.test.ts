import { describe, expect, it } from "vitest"
import {
  assertCashRecordCanBeWithdrawn,
  assertValidCashWithdrawalInput,
  calculateCashWithdrawalAvailableBalance,
} from "./create-cash-withdrawal"

const input = {
  cashRecordId: "cash-1",
  idempotencyKey: "withdrawal-1",
  userId: "user-1",
  branchId: "branch-1",
  amount: 25.5,
  reason: "Depósito bancario",
  notes: "Turno mañana",
}

const cashRecord = {
  id: "cash-1",
  status: "open",
  openingBalance: 100,
  cashIncome: 0,
  qrIncome: 0,
  cardIncome: 0,
  transferIncome: 0,
  cashExpenses: 0,
  movements: [
    { direction: "IN", amount: 80, paymentMethod: "efectivo", status: "posted" },
    { direction: "IN", amount: 500, paymentMethod: "qr", status: "posted" },
    { direction: "OUT", amount: 20, paymentMethod: "efectivo", status: "posted" },
  ],
}

describe("cash withdrawal domain", () => {
  it("accepts a positive money amount and a reason", () => {
    expect(() => assertValidCashWithdrawalInput(input)).not.toThrow()
  })

  it.each([0, -1, 1.001, Number.NaN])("rejects invalid withdrawal amount %s", (amount) => {
    expect(() => assertValidCashWithdrawalInput({ ...input, amount })).toThrow("Monto de retiro inválido")
  })

  it("requires a reason and idempotency key", () => {
    expect(() => assertValidCashWithdrawalInput({ ...input, reason: "  " })).toThrow("El motivo del retiro es requerido")
    expect(() => assertValidCashWithdrawalInput({ ...input, idempotencyKey: " " })).toThrow("Clave de retiro inválida")
  })

  it("calculates available physical cash without counting QR income", () => {
    expect(calculateCashWithdrawalAvailableBalance(cashRecord)).toBe(160)
  })

  it("rejects withdrawals from closed boxes or above available cash", () => {
    expect(() => assertCashRecordCanBeWithdrawn(null, 10)).toThrow("Registro de caja no encontrado")
    expect(() => assertCashRecordCanBeWithdrawn({ ...cashRecord, status: "closed" }, 10)).toThrow("La caja debe estar abierta para registrar un retiro")
    expect(() => assertCashRecordCanBeWithdrawn(cashRecord, 161)).toThrow("El retiro supera el efectivo disponible")
  })
})