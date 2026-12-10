import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { MobileSale } from "../../types/mobile"
import {
  filterSalesByPaymentMethod,
  getSaleAmount,
  getSaleFinancialSummary,
  getSalePaymentBreakdown,
  getSalesRequestFilters,
  isValidSalesDateRange,
  type SalesFilters,
} from "./sales-view-model.ts"

describe("sales view model", () => {
  const sales: MobileSale[] = [
    { id: "sale-1", date: "2026-12-01", clientName: "Ana", total: 100, paymentMethod: "efectivo", status: "completada" },
    {
      id: "sale-2",
      date: "2026-12-02",
      clientName: "Luis",
      total: 150,
      paymentMethod: "mixto",
      status: "pendiente",
      payments: [{ method: "efectivo", amount: 50 }, { method: "qr", amount: 100 }],
    },
    { id: "sale-3", date: "2026-12-03", clientName: "Eva", total: 80, paymentMethod: "tarjeta", status: "cancelada" },
  ]

  it("uses zero for missing or invalid sale amounts", () => {
    assert.equal(getSaleAmount(undefined), 0)
    assert.equal(getSaleAmount(null), 0)
    assert.equal(getSaleAmount("NaN"), 0)
    assert.equal(getSaleAmount(Number.POSITIVE_INFINITY), 0)
    assert.equal(getSaleAmount("125.50"), 125.5)
  })

  it("recovers zeroed sale totals from item subtotals or payment amounts", () => {
    assert.deepEqual(getSaleFinancialSummary({
      total: 0,
      subtotal: 0,
      tax: 0,
      discount: 0,
      payments: [{ method: "efectivo", amount: 168 }],
      items: [{ productId: "product-1", quantity: 1, price: 168, subtotal: 168 }],
    }), { subtotal: 168, tax: 0, discount: 0, total: 168 })

    assert.deepEqual(getSaleFinancialSummary({
      total: 0,
      subtotal: 0,
      tax: 0,
      discount: 0,
      payments: [{ method: "efectivo", amount: 168 }],
      items: [],
    }), { subtotal: 168, tax: 0, discount: 0, total: 168 })
  })

  it("filters by payment method including the individual methods in mixed payments", () => {
    assert.deepEqual(filterSalesByPaymentMethod(sales, "all"), sales)
    assert.deepEqual(filterSalesByPaymentMethod(sales, "efectivo").map((sale) => sale.id), ["sale-1", "sale-2"])
    assert.deepEqual(filterSalesByPaymentMethod(sales, "QR").map((sale) => sale.id), ["sale-2"])
    assert.deepEqual(filterSalesByPaymentMethod(sales, "mixto").map((sale) => sale.id), ["sale-2"])
    assert.deepEqual(filterSalesByPaymentMethod(sales, "cheque"), [])
  })

  it("uses payment details when available and falls back to the sale payment method", () => {
    assert.deepEqual(getSalePaymentBreakdown(sales[1]), sales[1].payments)
    assert.deepEqual(getSalePaymentBreakdown(sales[0]), [{ method: "efectivo", amount: 100 }])
  })

  it("validates custom date ranges without rejecting a single boundary", () => {
    assert.equal(isValidSalesDateRange("2026-12-01", "2026-12-31"), true)
    assert.equal(isValidSalesDateRange("2026-12-31", "2026-12-01"), false)
    assert.equal(isValidSalesDateRange("2026-12-01", null), true)
    assert.equal(isValidSalesDateRange(null, "2026-12-31"), true)
  })

  it("builds API filters without sending empty or invalid selections", () => {
    const filters: SalesFilters = {
      search: "  Ana  ",
      status: "all",
      paymentMethod: "qr",
      dateFilter: "custom",
      startDate: "2026-12-31",
      endDate: "2026-12-01",
      branchId: "all",
      limit: 25,
    }

    assert.deepEqual(getSalesRequestFilters(filters), {
      search: "Ana",
      status: undefined,
      dateFilter: "all",
      startDate: undefined,
      endDate: undefined,
      branchId: undefined,
      limit: 25,
    })
  })
})