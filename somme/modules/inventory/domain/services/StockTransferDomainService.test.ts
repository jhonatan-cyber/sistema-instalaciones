import { describe, expect, it } from "vitest"
import {
  validateTransferItemAvailability,
  calculateTransferDeltas,
  canExecuteTransferBetween,
  generateTransferDescription,
  calculateTransferValue,
} from "./StockTransferDomainService"

describe("StockTransferDomainService", () => {
  describe("validateTransferItemAvailability", () => {
    const stockChecker = (id: string, branch: string) => {
      if (id === "catalog-1" && branch === "branch-a") return 10
      if (id === "catalog-2" && branch === "branch-a") return 2
      return 0
    }

    it("returns valid when all items have sufficient stock", () => {
      const result = validateTransferItemAvailability(
        [{ catalogProductId: "catalog-1", quantity: 5 }],
        stockChecker,
        "branch-a",
      )
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it("detects insufficient stock", () => {
      const result = validateTransferItemAvailability(
        [{ catalogProductId: "catalog-2", quantity: 5 }],
        stockChecker,
        "branch-a",
      )
      expect(result.valid).toBe(false)
      expect(result.errors).toHaveLength(1)
      expect(result.errors[0]).toContain("Stock insuficiente")
    })

    it("returns per-item validation details", () => {
      const result = validateTransferItemAvailability(
        [
          { catalogProductId: "catalog-1", quantity: 5 },
          { catalogProductId: "catalog-2", quantity: 5 },
        ],
        stockChecker,
        "branch-a",
      )
      expect(result.items).toHaveLength(2)
      expect(result.items[0].availableStock).toBe(10)
      expect(result.items[1].availableStock).toBe(2)
    })

    it("handles empty items list", () => {
      const result = validateTransferItemAvailability([], stockChecker, "branch-a")
      expect(result.valid).toBe(true)
      expect(result.items).toHaveLength(0)
    })
  })

  describe("calculateTransferDeltas", () => {
    it("aggregates deltas by catalog product", () => {
      const deltas = calculateTransferDeltas([
        { catalogProductId: "catalog-1", quantity: 3 },
        { catalogProductId: "catalog-1", quantity: 2 },
        { catalogProductId: "catalog-2", quantity: 1 },
      ])
      expect(deltas.size).toBe(2)
      expect(deltas.get("catalog-1")?.delta).toBe(5)
      expect(deltas.get("catalog-2")?.delta).toBe(1)
    })
  })

  describe("canExecuteTransferBetween", () => {
    it("allows transfer between different branches", () => {
      expect(canExecuteTransferBetween("branch-a", "branch-b")).toBe(true)
    })

    it("rejects transfer between same branch", () => {
      expect(canExecuteTransferBetween("branch-a", "branch-a")).toBe(false)
    })
  })

  describe("generateTransferDescription", () => {
    it("generates description in Spanish", () => {
      expect(generateTransferDescription(3, "Central", "Norte")).toBe(
        "Transferencia de 3 producto(s) desde Central hacia Norte",
      )
    })
  })

  describe("calculateTransferValue", () => {
    it("calculates total value", () => {
      const value = calculateTransferValue([
        { catalogProductId: "cat-1", quantity: 2, unitPrice: 50 },
        { catalogProductId: "cat-2", quantity: 3, unitPrice: 30 },
      ])
      expect(value).toBe(190)
    })

    it("returns 0 for empty items", () => {
      expect(calculateTransferValue([])).toBe(0)
    })
  })
})
