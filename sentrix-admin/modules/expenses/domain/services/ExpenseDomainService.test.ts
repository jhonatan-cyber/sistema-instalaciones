import { describe, expect, it } from "vitest"
import {
  validateExpenseInput,
  normalizeExpenseAmount,
  groupExpensesByCategory,
  calculateTotalExpenses,
  determineExpenseRisk,
  canDeleteExpense,
} from "./ExpenseDomainService"

describe("ExpenseDomainService", () => {
  describe("validateExpenseInput", () => {
    const validInput = {
      date: "2026-01-01",
      description: "Compra de materiales",
      amount: 500,
      category: "Materiales",
      responsibleUserId: "user-1",
      branchId: "branch-1",
    }

    it("accepts valid input", () => {
      expect(validateExpenseInput(validInput).valid).toBe(true)
    })

    it("requires date", () => {
      const errors = validateExpenseInput({ ...validInput, date: "" }).errors
      expect(errors.some((e) => e.includes("fecha"))).toBe(true)
    })

    it("requires description", () => {
      const errors = validateExpenseInput({ ...validInput, description: "  " }).errors
      expect(errors.some((e) => e.includes("descripción"))).toBe(true)
    })

    it("requires positive amount", () => {
      const errors = validateExpenseInput({ ...validInput, amount: -10 }).errors
      expect(errors.some((e) => e.includes("monto"))).toBe(true)
    })

    it("requires category", () => {
      const errors = validateExpenseInput({ ...validInput, category: "" }).errors
      expect(errors.some((e) => e.includes("categoría"))).toBe(true)
    })

    it("requires responsible user", () => {
      const errors = validateExpenseInput({ ...validInput, responsibleUserId: "" }).errors
      expect(errors.some((e) => e.includes("usuario") || e.includes("responsable"))).toBe(true)
    })

    it("requires branch", () => {
      const errors = validateExpenseInput({ ...validInput, branchId: "" }).errors
      expect(errors.some((e) => e.includes("sucursal"))).toBe(true)
    })
  })

  describe("normalizeExpenseAmount", () => {
    it("parses string amount", () => {
      expect(normalizeExpenseAmount("500")).toBe(500)
    })

    it("returns 0 for NaN", () => {
      expect(normalizeExpenseAmount("abc")).toBe(0)
    })

    it("returns 0 for null", () => {
      expect(normalizeExpenseAmount(null)).toBe(0)
    })
  })

  describe("groupExpensesByCategory", () => {
    it("groups by category with totals", () => {
      const grouped = groupExpensesByCategory([
        { category: "A", amount: 100 },
        { category: "B", amount: 200 },
        { category: "A", amount: 50 },
      ])
      expect(grouped.get("A")?.total).toBe(150)
      expect(grouped.get("A")?.count).toBe(2)
      expect(grouped.get("B")?.total).toBe(200)
    })
  })

  describe("calculateTotalExpenses", () => {
    it("sums all expenses", () => {
      expect(calculateTotalExpenses([{ amount: 100 }, { amount: 200 }])).toBe(300)
    })

    it("returns 0 for empty", () => {
      expect(calculateTotalExpenses([])).toBe(0)
    })
  })

  describe("determineExpenseRisk", () => {
    it("returns normal for low amounts", () => {
      expect(determineExpenseRisk({ amount: 100, category: "X" })).toBe("normal")
    })

    it("returns elevated for medium amounts", () => {
      expect(determineExpenseRisk({ amount: 1500, category: "X" })).toBe("elevated")
    })

    it("returns high for very large amounts", () => {
      expect(determineExpenseRisk({ amount: 10000, category: "X" })).toBe("high")
    })

    it("uses custom threshold", () => {
      expect(determineExpenseRisk({ amount: 300, category: "X", threshold: 500 })).toBe("normal")
    })
  })

  describe("canDeleteExpense", () => {
    it("allows deleting normal expenses", () => {
      expect(canDeleteExpense({}).canDelete).toBe(true)
    })

    it("blocks deleting cancelled expenses", () => {
      expect(canDeleteExpense({ status: "cancelada" }).canDelete).toBe(false)
    })
  })
})
