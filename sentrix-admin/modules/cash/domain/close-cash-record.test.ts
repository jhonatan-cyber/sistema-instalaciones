import { describe, expect, it } from "vitest"
import {
  assertCashRecordCanBeClosed,
  assertValidCloseCashRecordInput,
  calculateCashClosureReconciliation,
} from "./close-cash-record"

const cashRecord = {
  id: "cash-1",
  date: new Date("2026-04-24T12:00:00.000Z"),
  openingBalance: 100,
  cashIncome: 80,
  qrIncome: 20,
  cardIncome: 10,
  transferIncome: 5,
  cashExpenses: 15,
  status: "open",
}

describe("cash closure domain", () => {
  it("requires final cash count", () => {
    expect(() => assertValidCloseCashRecordInput({
      cashRecordId: "cash-1",
      finalCashCount: null,
      closedByUserId: "user-1",
      closedByLabel: "user@test.com",
    })).toThrow("Monto final es requerido")
  })

  it("rejects missing or already closed cash records", () => {
    expect(() => assertCashRecordCanBeClosed(null)).toThrow("Registro de caja no encontrado")
    expect(() => assertCashRecordCanBeClosed({
      ...cashRecord,
      status: "closed",
    })).toThrow("Esta caja ya está cerrada")
  })

  it("calculates reconciliation totals", () => {
    const reconciliation = calculateCashClosureReconciliation({
      cashRecord,
      sales: [
        { status: "completada", paymentMethod: "efectivo", total: 80 },
        { status: "completada", paymentMethod: "qr", total: 20 },
        { status: "cancelada", paymentMethod: "efectivo", total: 10 },
      ],
      expenses: [{ amount: 15 }],
      purchases: [{ total: 25 }],
      finalCashCount: 130,
    })

    expect(reconciliation.paymentTotals).toEqual({ efectivo: 80, qr: 20 })
    expect(reconciliation.totalIncome).toBe(100)
    expect(reconciliation.expectedBalance).toBe(160)
    expect(reconciliation.expectedCash).toBe(140)
    expect(reconciliation.cashDiscrepancy).toBe(-10)
  })

  it("reparte ventas con pago dividido entre sus métodos en el cierre", () => {
    const reconciliation = calculateCashClosureReconciliation({
      cashRecord,
      sales: [
        {
          status: "completada",
          paymentMethod: "mixto",
          payments: [
            { method: "efectivo", amount: 5 },
            { method: "qr", amount: 15 },
          ],
          total: 20,
        },
        { status: "completada", paymentMethod: "efectivo", total: 80 },
      ],
      expenses: [],
      purchases: [],
      finalCashCount: 150,
    })

    expect(reconciliation.paymentTotals).toEqual({ efectivo: 85, qr: 15 })
    expect(reconciliation.paymentTotals.mixto).toBeUndefined()
    expect(reconciliation.salesCount).toBe(2)
    expect(reconciliation.totalIncome).toBe(100)
  })

  it("no descuenta dos veces una venta cancelada", () => {
    const reconciliation = calculateCashClosureReconciliation({
      cashRecord: { ...cashRecord, openingBalance: 80 },
      sales: [
        { status: "completada", paymentMethod: "efectivo", total: 3949 },
        { status: "cancelada", paymentMethod: "efectivo", total: 3150 },
      ],
      expenses: [{ amount: 20 }],
      purchases: [],
      finalCashCount: 4009,
    })

    expect(reconciliation.totalCancelled).toBe(3150)
    expect(reconciliation.expectedCash).toBe(4009)
    expect(reconciliation.cashDiscrepancy).toBe(0)
  })

  it("calcula correctamente efectivo y QR de una venta mixta", () => {
    const reconciliation = calculateCashClosureReconciliation({
      cashRecord: { ...cashRecord, openingBalance: 80 },
      sales: [
        { status: "completada", paymentMethod: "efectivo", total: 3949 },
        {
          status: "completada",
          paymentMethod: "mixto",
          payments: [
            { method: "efectivo", amount: 1800 },
            { method: "qr", amount: 922 },
          ],
          total: 2722,
        },
      ],
      expenses: [{ amount: 20 }],
      purchases: [],
      finalCashCount: 5809,
    })

    expect(reconciliation.paymentTotals).toEqual({ efectivo: 5749, qr: 922 })
    expect(reconciliation.expectedCash).toBe(5809)
    expect(reconciliation.cashDiscrepancy).toBe(0)
  })

  it("usa el ledger como fuente de saldo esperado cuando hay movimientos", () => {
    const reconciliation = calculateCashClosureReconciliation({
      cashRecord: { ...cashRecord, cashIncome: 999, cashExpenses: 999 },
      sales: [],
      expenses: [],
      purchases: [],
      finalCashCount: 130,
      ledger: {
        hasLedgerMovements: true,
        paymentTotals: { efectivo: 80, qr: 20 },
        totalIncome: 100,
        totalOutgoing: 35,
        expectedBalance: 165,
        cashIncome: 80,
        qrIncome: 20,
        cardIncome: 0,
        transferIncome: 0,
      },
    })

    expect(reconciliation.totalIncome).toBe(100)
    expect(reconciliation.expectedBalance).toBe(165)
    expect(reconciliation.expectedCash).toBe(145)
    expect(reconciliation.cashDiscrepancy).toBe(-15)
  })

  it("cae al cálculo legacy cuando no hay movimientos publicados", () => {
    const reconciliation = calculateCashClosureReconciliation({
      cashRecord,
      sales: [{ status: "completada", paymentMethod: "efectivo", total: 80 }],
      expenses: [{ amount: 15 }],
      purchases: [],
      finalCashCount: 130,
      ledger: {
        hasLedgerMovements: false,
        paymentTotals: {},
        totalIncome: 0,
        totalOutgoing: 0,
        expectedBalance: 100,
        cashIncome: 0,
        qrIncome: 0,
        cardIncome: 0,
        transferIncome: 0,
      },
    })

    expect(reconciliation.totalIncome).toBe(80)
    expect(reconciliation.expectedBalance).toBe(165)
  })
})
