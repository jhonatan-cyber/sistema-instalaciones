import { describe, expect, it } from "vitest"
import {
  assertRefundAmountWithinSaleCash,
  assertRefundItemsWithinAvailable,
  assertRefundAmountWithinSaleTotal,
  assertValidRegisterSaleRefundInput,
  buildRefundCashMetadataUpdate,
  buildSaleRefundRecord,
  getSaleCashRefundableAmount,
} from "./refund-sale"

describe("refund sale domain", () => {
  it("validates required refund input", () => {
    expect(() =>
      assertValidRegisterSaleRefundInput({
        saleId: "sale-1",
        amount: 10,
      }),
    ).not.toThrow()
  })

  it("rejects refunds bigger than sale total", () => {
    expect(() => assertRefundAmountWithinSaleTotal(120, 100)).toThrow(
      "El monto de devolución no puede exceder el total de la venta",
    )
  })

  it("limita el monto devolvable a la parte en efectivo en pagos divididos", () => {
    const sale = {
      total: 100,
      paymentMethod: "mixto",
      payments: [
        { method: "efectivo", amount: 40 },
        { method: "qr", amount: 60 },
      ],
    }

    expect(getSaleCashRefundableAmount(sale)).toBe(40)
    expect(() => assertRefundAmountWithinSaleCash(41, sale)).toThrow(
      "no puede exceder la parte pagada en efectivo (Bs 40.00)",
    )
    expect(() => assertRefundAmountWithinSaleCash(40, sale)).not.toThrow()
  })

  it("mantiene el total devolvable en ventas de pago único o legacy", () => {
    expect(
      getSaleCashRefundableAmount({ total: 100, paymentMethod: "efectivo" }),
    ).toBe(100)
    expect(
      getSaleCashRefundableAmount({
        total: 100,
        paymentMethod: "mixto",
        payments: [{ method: "efectivo", amount: 100 }],
      }),
    ).toBe(100)
    expect(() =>
      assertRefundAmountWithinSaleCash(100, {
        total: 100,
        paymentMethod: "efectivo",
      }),
    ).not.toThrow()
  })

  it("no permite devolver más que la parte en efectivo aunque no supere el total", () => {
    const sale = {
      total: 200,
      paymentMethod: "mixto",
      payments: [
        { method: "efectivo", amount: 50 },
        { method: "transferencia", amount: 150 },
      ],
    }

    // 50 <= 200, pero excede la parte en efectivo
    expect(() => assertRefundAmountWithinSaleCash(50, sale)).not.toThrow()
    expect(() => assertRefundAmountWithinSaleCash(51, sale)).toThrow(
      "parte pagada en efectivo",
    )
  })

  it("builds refund record and metadata update", () => {
    const refund = buildSaleRefundRecord({
      saleId: "sale-1",
      amount: 25,
      paymentMethod: "qr",
      now: 123,
      timestamp: "2026-04-24T10:00:00.000Z",
    })

    const metadata = buildRefundCashMetadataUpdate(
      {
        paymentMethods: {
          efectivo: { total: 50, count: 1, sales: [] },
        },
      },
      25,
      refund,
    )

    expect(refund).toMatchObject({
      id: "refund_123",
      saleId: "sale-1",
      amount: 25,
      originalPaymentMethod: "qr",
    })
    expect(metadata.paymentMethods.efectivo.total).toBe(25)
    expect(metadata.refunds).toHaveLength(1)
  })

  it("rechaza cantidades de productos que ya fueron devueltas", () => {
    expect(() => assertRefundItemsWithinAvailable(
      [{ productId: "product-1", quantity: 2 }],
      [{ productId: "product-1", quantity: 2 }],
      [{
        id: "refund-1",
        saleId: "sale-1",
        clientName: "Cliente",
        amount: 10,
        reason: "Cambio",
        notes: "",
        timestamp: new Date().toISOString(),
        originalPaymentMethod: "efectivo",
        items: [{ productId: "product-1", quantity: 1 }],
      }],
    )).toThrow("excede la cantidad disponible")
  })
})
