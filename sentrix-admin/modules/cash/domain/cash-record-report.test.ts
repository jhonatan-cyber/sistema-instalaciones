import { describe, expect, it } from "vitest"
import { summarizeCashRecordReport } from "./cash-record-report"

describe("summarizeCashRecordReport", () => {
  it("groups sales by payment method and calculates reconciliation totals", () => {
    const summary = summarizeCashRecordReport(
      {
        openingBalance: 50,
        closingBalance: 175,
      },
      [
        { paymentMethod: "efectivo", total: 100 },
        { paymentMethod: "qr", total: 25 },
        { paymentMethod: null, total: 50 },
      ],
    )

    expect(summary).toEqual({
      paymentTotals: {
        efectivo: 150,
        qr: 25,
      },
      totalSales: 175,
      expectedCash: 150,
      expectedTotal: 225,
      discrepancy: -50,
    })
  })

  it("reparte ventas con pagos divididos entre sus métodos", () => {
    const summary = summarizeCashRecordReport(
      {
        openingBalance: 0,
        closingBalance: 40,
      },
      [
        {
          paymentMethod: "mixto",
          payments: [
            { method: "efectivo", amount: 25 },
            { method: "qr", amount: 15 },
          ],
          total: 40,
        },
        { paymentMethod: "efectivo", total: 10 },
      ],
    )

    expect(summary.paymentTotals).toEqual({ efectivo: 35, qr: 15 })
    expect(summary.paymentTotals.mixto).toBeUndefined()
    expect(summary.totalSales).toBe(50)
    expect(summary.expectedCash).toBe(35)
  })
})
