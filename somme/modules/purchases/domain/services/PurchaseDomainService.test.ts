import { describe, expect, it } from "vitest"
import {
  validatePurchaseItems,
  calculatePurchaseSubtotal,
  calculatePurchaseTotal,
  isValidUuid,
  canEditPurchaseStatus,
  calculatePurchaseRemainingAmount,
  validateCreatePurchaseInput,
} from "./PurchaseDomainService"

describe("PurchaseDomainService", () => {
  describe("validatePurchaseItems", () => {
    it("accepts valid items", () => {
      expect(validatePurchaseItems([
        { productId: "prod-1", quantity: 2, price: 50, subtotal: 100 },
      ]).valid).toBe(true)
    })

    it("requires at least one item", () => {
      expect(validatePurchaseItems([]).valid).toBe(false)
    })

    it("rejects missing productId", () => {
      expect(validatePurchaseItems([
        { productId: "", quantity: 1, price: 10, subtotal: 10 },
      ]).valid).toBe(false)
    })

    it("rejects zero quantity", () => {
      expect(validatePurchaseItems([
        { productId: "prod-1", quantity: 0, price: 10, subtotal: 0 },
      ]).valid).toBe(false)
    })

    it("detects subtotal mismatch", () => {
      const result = validatePurchaseItems([
        { productId: "prod-1", quantity: 2, price: 50, subtotal: 200 },
      ])
      expect(result.valid).toBe(false)
      expect(result.errors[0]).toContain("subtotal")
    })
  })

  describe("calculatePurchaseSubtotal", () => {
    it("sums items", () => {
      expect(calculatePurchaseSubtotal([
        { quantity: 2, price: 50 },
        { quantity: 1, price: 100 },
      ])).toBe(200)
    })
  })

  describe("calculatePurchaseTotal", () => {
    it("adds tax to subtotal", () => {
      expect(calculatePurchaseTotal({ subtotal: 100, tax: 21 })).toBe(121)
    })
  })

  describe("isValidUuid", () => {
    it("accepts valid UUID", () => {
      expect(isValidUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(true)
    })

    it("rejects non-UUID", () => {
      expect(isValidUuid("not-a-uuid")).toBe(false)
    })

    it("rejects null", () => {
      expect(isValidUuid(null)).toBe(false)
    })
  })

  describe("canEditPurchaseStatus", () => {
    it("blocks cancelled purchases", () => {
      expect(canEditPurchaseStatus("cancelada")).toBe(false)
    })

    it("allows other statuses", () => {
      expect(canEditPurchaseStatus("activa")).toBe(true)
    })
  })

  describe("calculatePurchaseRemainingAmount", () => {
    it("calculates remaining", () => {
      expect(calculatePurchaseRemainingAmount({ total: 1000, paidAmount: 300 })).toBe(700)
    })

    it("never goes negative", () => {
      expect(calculatePurchaseRemainingAmount({ total: 100, paidAmount: 200 })).toBe(0)
    })
  })

  describe("validateCreatePurchaseInput", () => {
    it("requires supplierId", () => {
      const errors = validateCreatePurchaseInput({}).errors
      expect(errors.some((e) => e.includes("proveedor"))).toBe(true)
    })

    it("requires buyerUserId", () => {
      const errors = validateCreatePurchaseInput({ supplierId: "sup-1" }).errors
      expect(errors.some((e) => e.includes("comprador"))).toBe(true)
    })

    it("requires branchId", () => {
      const errors = validateCreatePurchaseInput({
        supplierId: "sup-1",
        buyerUserId: "user-1",
      }).errors
      expect(errors.some((e) => e.includes("sucursal"))).toBe(true)
    })
  })
})
