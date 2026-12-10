import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  calculateSaleEditTotals,
  getCashRefundableAmount,
  getRefundableSaleQuantities,
  reallocateSalePayments,
} from "./sale-edit.ts"

describe("mobile sale editing", () => {
  it("recalculates line totals with tax and discount", () => {
    assert.deepEqual(calculateSaleEditTotals([
      { quantity: 2, price: 19.95 },
      { quantity: 1, price: 10 },
    ], 4.5, 2), {
      subtotal: 49.9,
      tax: 4.5,
      discount: 2,
      total: 52.4,
    })
  })

  it("preserves mixed payment methods and makes their sum equal the revised total", () => {
    const payments = reallocateSalePayments([
      { method: "efectivo", amount: 40 },
      { method: "qr", amount: 60 },
    ], 88.88, "efectivo")

    assert.deepEqual(payments, [
      { method: "efectivo", amount: 35.55 },
      { method: "qr", amount: 53.33 },
    ])
    assert.equal(payments.reduce((sum, payment) => sum + payment.amount, 0), 88.88)
  })

  it("falls back to the sale payment method when no split is available", () => {
    assert.deepEqual(reallocateSalePayments(null, 25, "qr"), [{ method: "qr", amount: 25 }])
  })

  it("distributes rounding cents without changing very small multi-method totals", () => {
    const payments = reallocateSalePayments([
      { method: "efectivo", amount: 1 },
      { method: "qr", amount: 1 },
      { method: "tarjeta", amount: 1 },
      { method: "transferencia", amount: 1 },
    ], 0.02, "efectivo")

    assert.equal(payments.reduce((sum, payment) => sum + payment.amount, 0), 0.02)
  })

  it("subtracts previous refunds from each product's refundable quantities", () => {
    assert.deepEqual(getRefundableSaleQuantities([
      { productId: "product-1", quantity: 1 },
      { productId: "product-1", quantity: 2 },
      { productId: "product-2", quantity: 1 },
    ], [{ amount: 10, items: [{ productId: "product-1", quantity: 2 }] }]), [1, 0, 1])
  })

  it("caps cash refunds by split-cash payments and amounts already refunded", () => {
    assert.equal(getCashRefundableAmount(100, [
      { method: "efectivo", amount: 35 },
      { method: "qr", amount: 65 },
    ], [{ amount: 10 }]), 25)
    assert.equal(getCashRefundableAmount(100, [
      { method: "qr", amount: 100 },
      { method: "tarjeta", amount: 0 },
    ], []), 0)
  })
})