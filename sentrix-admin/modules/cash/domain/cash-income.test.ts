import { describe, expect, it } from "vitest"
import {
  normalizePaymentMethod,
  registerSaleIncomeInMetadata,
  registerSalePaymentsInMetadata,
  resolveCashIncomeField,
  recordPaymentMethodReclassification,
} from "./cash-income"

describe("cash income domain", () => {
  it("normalizes empty payment method to efectivo", () => {
    expect(normalizePaymentMethod(null)).toBe("efectivo")
    expect(normalizePaymentMethod(" QR ")).toBe("qr")
  })

  it("resolves income fields by payment method", () => {
    expect(resolveCashIncomeField("efectivo")).toBe("cashIncome")
    expect(resolveCashIncomeField("qr")).toBe("qrIncome")
    expect(resolveCashIncomeField("tarjeta")).toBe("cardIncome")
    expect(resolveCashIncomeField("transferencia")).toBe("transferIncome")
    expect(resolveCashIncomeField("otro")).toBe("cashIncome")
  })

  it("adds sale income to payment method metadata", () => {
    const result = registerSaleIncomeInMetadata({
      metadata: null,
      paymentMethod: "qr",
      total: 120,
      saleId: "sale-1",
      clientName: "Cliente",
      timestamp: "2026-04-24T00:00:00.000Z",
    })

    expect(result.incomeField).toBe("qrIncome")
    expect(result.metadata.paymentMethods?.qr).toEqual({
      total: 120,
      count: 1,
      sales: [
        {
          saleId: "sale-1",
          clientName: "Cliente",
          amount: 120,
          timestamp: "2026-04-24T00:00:00.000Z",
        },
      ],
    })
  })

  it("increments existing payment method metadata", () => {
    const result = registerSaleIncomeInMetadata({
      metadata: {
        paymentMethods: {
          efectivo: {
            total: 50,
            count: 1,
            sales: [
              {
                saleId: "sale-old",
                clientName: "Anterior",
                amount: 50,
                timestamp: "2026-04-23T00:00:00.000Z",
              },
            ],
          },
        },
      },
      paymentMethod: "efectivo",
      total: 25,
      saleId: "sale-new",
      clientName: "Nuevo",
      timestamp: "2026-04-24T00:00:00.000Z",
    })

    expect(result.metadata.paymentMethods?.efectivo.total).toBe(75)
    expect(result.metadata.paymentMethods?.efectivo.count).toBe(2)
    expect(result.metadata.paymentMethods?.efectivo.sales).toHaveLength(2)
  })

  describe("registerSalePaymentsInMetadata (pagos divididos)", () => {
    it("reparte cada monto en su bucket y devuelve los incrementos por campo", () => {
      const result = registerSalePaymentsInMetadata({
        metadata: null,
        payments: [
          { method: "efectivo", amount: 50 },
          { method: "qr", amount: 70 },
        ],
        saleId: "sale-1",
        clientName: "Cliente",
        timestamp: "2026-04-24T00:00:00.000Z",
      })

      expect(result.metadata.paymentMethods?.efectivo).toEqual({
        total: 50,
        count: 1,
        sales: [
          {
            saleId: "sale-1",
            clientName: "Cliente",
            amount: 50,
            timestamp: "2026-04-24T00:00:00.000Z",
          },
        ],
      })
      expect(result.metadata.paymentMethods?.qr.total).toBe(70)
      expect(result.incomeIncrements).toEqual({
        cashIncome: 50,
        qrIncome: 70,
      })
    })

    it("acumula en buckets existentes sin pisar otras ventas", () => {
      const result = registerSalePaymentsInMetadata({
        metadata: {
          paymentMethods: {
            efectivo: {
              total: 30,
              count: 1,
              sales: [
                {
                  saleId: "sale-old",
                  clientName: "Anterior",
                  amount: 30,
                  timestamp: "2026-04-23T00:00:00.000Z",
                },
              ],
            },
          },
        },
        payments: [{ method: "efectivo", amount: 20 }],
        saleId: "sale-new",
        clientName: "Nuevo",
        timestamp: "2026-04-24T00:00:00.000Z",
      })

      expect(result.metadata.paymentMethods?.efectivo.total).toBe(50)
      expect(result.metadata.paymentMethods?.efectivo.count).toBe(2)
      expect(result.incomeIncrements).toEqual({ cashIncome: 20 })
    })

    it("agrupa varios pagos del mismo campo de ingreso", () => {
      const result = registerSalePaymentsInMetadata({
        metadata: null,
        payments: [
          { method: "efectivo", amount: 30 },
          { method: "qr", amount: 40 },
          { method: "transferencia", amount: 10 },
        ],
        saleId: "sale-1",
        clientName: "Cliente",
        timestamp: "2026-04-24T00:00:00.000Z",
      })

      expect(result.incomeIncrements).toEqual({
        cashIncome: 30,
        qrIncome: 40,
        transferIncome: 10,
      })
    })
  })

  describe("recordPaymentMethodReclassification", () => {
    it("records a payment method change in metadata", () => {
      const result = recordPaymentMethodReclassification({
        saleId: "sale-1",
        oldPaymentMethod: "efectivo",
        newPaymentMethod: "qr",
        amount: 100,
        timestamp: "2026-05-19T00:00:00.000Z",
      })

      expect(result.reclassification).toEqual({
        type: "payment_method_change",
        saleId: "sale-1",
        oldPaymentMethod: "efectivo",
        newPaymentMethod: "qr",
        amount: 100,
        timestamp: "2026-05-19T00:00:00.000Z",
        description: "Venta sale-1: efectivo → qr ($100)",
      })

      expect(result.metadata.reclassifications).toHaveLength(1)
      expect(result.metadata.reclassifications![0]).toEqual(result.reclassification)
    })

    it("appends to existing reclassifications", () => {
      const existingMetadata = {
        paymentMethods: {},
        reclassifications: [
          {
            type: "payment_method_change" as const,
            saleId: "sale-0",
            oldPaymentMethod: "qr",
            newPaymentMethod: "efectivo",
            amount: 50,
            timestamp: "2026-05-18T00:00:00.000Z",
            description: "Venta sale-0: qr → efectivo ($50)",
          },
        ],
      }

      const result = recordPaymentMethodReclassification({
        metadata: existingMetadata,
        saleId: "sale-1",
        oldPaymentMethod: "efectivo",
        newPaymentMethod: "transferencia",
        amount: 200,
      })

      expect(result.metadata.reclassifications).toHaveLength(2)
      expect(result.metadata.reclassifications![1].saleId).toBe("sale-1")
    })

    it("normalizes payment methods in the record", () => {
      const result = recordPaymentMethodReclassification({
        saleId: "sale-1",
        oldPaymentMethod: " EFECTIVO ",
        newPaymentMethod: "QR",
        amount: 100,
      })

      expect(result.reclassification.oldPaymentMethod).toBe("efectivo")
      expect(result.reclassification.newPaymentMethod).toBe("qr")
    })

    it("generates timestamp when not provided", () => {
      const result = recordPaymentMethodReclassification({
        saleId: "sale-1",
        oldPaymentMethod: "efectivo",
        newPaymentMethod: "qr",
        amount: 100,
      })

      expect(result.reclassification.timestamp).toBeDefined()
      expect(new Date(result.reclassification.timestamp).getTime()).toBeLessThanOrEqual(
        Date.now(),
      )
    })
  })
})
