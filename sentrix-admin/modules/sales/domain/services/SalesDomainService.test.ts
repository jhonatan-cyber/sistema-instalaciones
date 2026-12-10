import { describe, expect, it } from "vitest"
import {
  validateSaleItems,
  calculateSaleSubtotal,
  calculateSaleTotal,
  resolveInitialInstallationStatus,
  saleRequiresInstallation,
  calculateRefundImpact,
  canRefundSale,
} from "./SalesDomainService"

describe("SalesDomainService", () => {
  describe("validateSaleItems", () => {
    it("returns valid for correct items", () => {
      const result = validateSaleItems([
        { productId: "prod-1", quantity: 2, price: 50 },
      ])
      expect(result.valid).toBe(true)
    })

    it("requires at least one item", () => {
      const result = validateSaleItems([])
      expect(result.valid).toBe(false)
      expect(result.errors[0]).toContain("al menos un producto")
    })

    it("rejects null items", () => {
      const result = validateSaleItems(null)
      expect(result.valid).toBe(false)
    })

    it("rejects items with no productId", () => {
      const result = validateSaleItems([{ productId: null, quantity: 1, price: 10 }])
      expect(result.valid).toBe(false)
      expect(result.errors[0]).toContain("producto requerido")
    })

    it("rejects negative quantity", () => {
      const result = validateSaleItems([{ productId: "prod-1", quantity: -1, price: 10 }])
      expect(result.valid).toBe(false)
      expect(result.errors[0]).toContain("cantidad")
    })

    it("rejects negative price", () => {
      const result = validateSaleItems([{ productId: "prod-1", quantity: 1, price: -10 }])
      expect(result.valid).toBe(false)
      expect(result.errors[0]).toContain("precio")
    })
  })

  describe("calculateSaleSubtotal", () => {
    it("calculates from items", () => {
      expect(calculateSaleSubtotal([
        { quantity: 2, price: 50 },
        { quantity: 1, price: 100 },
      ])).toBe(200)
    })

    it("handles empty array", () => {
      expect(calculateSaleSubtotal([])).toBe(0)
    })
  })

  describe("calculateSaleTotal", () => {
    it("applies tax and discount", () => {
      expect(calculateSaleTotal({ subtotal: 100, tax: 21, discount: 10 })).toBe(111)
    })

    it("returns subtotal when no tax or discount", () => {
      expect(calculateSaleTotal({ subtotal: 100 })).toBe(100)
    })
  })

  describe("resolveInitialInstallationStatus", () => {
    it("returns pendiente when installer set", () => {
      expect(resolveInitialInstallationStatus({ installerId: "inst-1" })).toBe("pendiente")
    })

    it("returns pendiente when installation cost > 0", () => {
      expect(resolveInitialInstallationStatus({ installationCost: 50 })).toBe("pendiente")
    })

    it("returns pendiente when installation details exist", () => {
      expect(resolveInitialInstallationStatus({ installationDetails: "detalles" })).toBe("pendiente")
    })

    it("returns sin_instalacion by default", () => {
      expect(resolveInitialInstallationStatus({})).toBe("sin_instalacion")
    })

    it("returns sin_instalacion when installer is none", () => {
      expect(resolveInitialInstallationStatus({ installerId: "none" })).toBe("sin_instalacion")
    })
  })

  describe("saleRequiresInstallation", () => {
    it("requires when installer set", () => {
      expect(saleRequiresInstallation({ installerId: "inst-1" })).toBe(true)
    })

    it("does not require with no installer", () => {
      expect(saleRequiresInstallation({})).toBe(false)
    })
  })

  describe("calculateRefundImpact", () => {
    it("calculates new total and percentage", () => {
      const result = calculateRefundImpact(200, 50)
      expect(result.newTotal).toBe(150)
      expect(result.refundPercentage).toBeCloseTo(25)
    })

    it("never goes below 0", () => {
      const result = calculateRefundImpact(100, 200)
      expect(result.newTotal).toBe(0)
    })
  })

  describe("canRefundSale", () => {
    it("allows cash refunds", () => {
      expect(canRefundSale({ paymentMethod: "efectivo" }).canRefund).toBe(true)
    })

    it("blocks non-cash refunds by default", () => {
      expect(canRefundSale({ paymentMethod: "qr" }).canRefund).toBe(false)
    })

    it("allows non-cash when configured", () => {
      expect(canRefundSale({ paymentMethod: "qr", allowNonCashRefunds: true }).canRefund).toBe(true)
    })
  })
})
