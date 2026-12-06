import { describe, expect, it } from "vitest"
import {
  isQuotationActive,
  isQuotationExpired,
  shouldMarkQuotationExpired,
  validateQuotationItems,
  calculateQuotationSubtotal,
  calculateQuotationTotal,
  canConvertToSale,
  validateCreateQuotationInput,
  determineQuotationStatus,
} from "./QuotationDomainService"

describe("QuotationDomainService", () => {
  describe("isQuotationActive", () => {
    it("returns true for active", () => {
      expect(isQuotationActive({ status: "activa" })).toBe(true)
    })

    it("returns false for expired", () => {
      expect(isQuotationActive({ status: "vencida" })).toBe(false)
    })
  })

  describe("isQuotationExpired", () => {
    it("returns true for past date", () => {
      const pastDate = new Date()
      pastDate.setDate(pastDate.getDate() - 1)
      expect(isQuotationExpired(pastDate.toISOString())).toBe(true)
    })

    it("returns false for future date", () => {
      const futureDate = new Date()
      futureDate.setDate(futureDate.getDate() + 30)
      expect(isQuotationExpired(futureDate.toISOString())).toBe(false)
    })
  })

  describe("shouldMarkQuotationExpired", () => {
    it("marks active past-date quotation", () => {
      const pastDate = new Date()
      pastDate.setDate(pastDate.getDate() - 1)
      expect(shouldMarkQuotationExpired({ status: "activa", validUntil: pastDate })).toBe(true)
    })

    it("does not mark already expired quotation", () => {
      const pastDate = new Date()
      pastDate.setDate(pastDate.getDate() - 1)
      expect(shouldMarkQuotationExpired({ status: "vencida", validUntil: pastDate })).toBe(false)
    })
  })

  describe("validateQuotationItems", () => {
    it("accepts valid items", () => {
      expect(validateQuotationItems([
        { productId: "prod-1", productCatalogId: null, productName: "P1", quantity: 2, price: 50, subtotal: 100 },
      ]).valid).toBe(true)
    })

    it("requires at least one item", () => {
      expect(validateQuotationItems([]).valid).toBe(false)
    })

    it("requires productId or productCatalogId", () => {
      expect(validateQuotationItems([
        { productId: null, productCatalogId: null, productName: null, quantity: 1, price: 10, subtotal: 10 },
      ]).valid).toBe(false)
    })

    it("rejects zero quantity", () => {
      expect(validateQuotationItems([
        { productId: "p1", productCatalogId: null, productName: null, quantity: 0, price: 10, subtotal: 0 },
      ]).valid).toBe(false)
    })
  })

  describe("calculateQuotationSubtotal", () => {
    it("calculates from items", () => {
      expect(calculateQuotationSubtotal([
        { productId: "p1", productCatalogId: null, productName: null, quantity: 2, price: 50, subtotal: 100 },
        { productId: "p2", productCatalogId: null, productName: null, quantity: 1, price: 100, subtotal: 100 },
      ])).toBe(200)
    })
  })

  describe("calculateQuotationTotal", () => {
    it("includes all components", () => {
      expect(calculateQuotationTotal({
        subtotal: 100, tax: 0, discount: 10, installationCost: 50, iva: 21,
      })).toBe(161)
    })
  })

  describe("canConvertToSale", () => {
    it("allows converting active quotation", () => {
      const futureDate = new Date()
      futureDate.setDate(futureDate.getDate() + 30)
      expect(canConvertToSale({ status: "activa", validUntil: futureDate }).canConvert).toBe(true)
    })

    it("blocks already converted", () => {
      const futureDate = new Date()
      futureDate.setDate(futureDate.getDate() + 30)
      expect(canConvertToSale({ status: "convertida", validUntil: futureDate }).canConvert).toBe(false)
    })

    it("blocks expired quotation", () => {
      const pastDate = new Date()
      pastDate.setDate(pastDate.getDate() - 1)
      expect(canConvertToSale({ status: "activa", validUntil: pastDate }).canConvert).toBe(false)
    })
  })

  describe("validateCreateQuotationInput", () => {
    it("requires date", () => {
      const errors = validateCreateQuotationInput({}).errors
      expect(errors.some((e) => e.includes("fecha"))).toBe(true)
    })

    it("requires seller", () => {
      const errors = validateCreateQuotationInput({ date: "2026-01-01" }).errors
      expect(errors.some((e) => e.includes("vendedor"))).toBe(true)
    })

    it("requires items", () => {
      const errors = validateCreateQuotationInput({ date: "2026-01-01", sellerUserId: "u1" }).errors
      expect(errors.some((e) => e.includes("items"))).toBe(true)
    })

    it("requires validUntil", () => {
      const errors = validateCreateQuotationInput({
        date: "2026-01-01",
        sellerUserId: "u1",
        items: [{ productId: "p1", productCatalogId: null, productName: null, quantity: 1, price: 10, subtotal: 10 }],
      }).errors
      expect(errors.some((e) => e.includes("validez"))).toBe(true)
    })
  })

  describe("determineQuotationStatus", () => {
    it("expires active quotation past date", () => {
      const pastDate = new Date()
      pastDate.setDate(pastDate.getDate() - 1)
      expect(determineQuotationStatus("activa", pastDate)).toBe("vencida")
    })

    it("keeps non-active status", () => {
      const pastDate = new Date()
      pastDate.setDate(pastDate.getDate() - 1)
      expect(determineQuotationStatus("convertida", pastDate)).toBe("convertida")
    })
  })
})
