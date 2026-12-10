import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { MobileExpense } from "../../types/mobile"
import {
  buildExpenseDateTime,
  calculateExpenseStats,
  getExpenseCategoryOptions,
  getExpenseDateFields,
  matchesExpenseDateRange,
  parseExpenseAmount,
} from "./expense-view-model.ts"

describe("mobile expense view model", () => {
  it("validates and combines the date and time in the backend format", () => {
    assert.equal(buildExpenseDateTime("2026-02-28", "09:05"), "2026-02-28T09:05:00")
    assert.equal(buildExpenseDateTime("2026-02-30", "09:05"), null)
    assert.equal(buildExpenseDateTime("2026-02-28", "24:00"), null)
  })

  it("parses positive amounts with either decimal separator", () => {
    assert.equal(parseExpenseAmount("25.75"), 25.75)
    assert.equal(parseExpenseAmount("25,75"), 25.75)
    assert.equal(parseExpenseAmount("0"), null)
    assert.equal(parseExpenseAmount("abc"), null)
  })

  it("combines the backend categories with defaults without duplicates", () => {
    const categories = getExpenseCategoryOptions(["Suministros", "Insumos"], "Servicios externos")
    assert.equal(categories.filter((category) => category === "Suministros").length, 1)
    assert.ok(categories.includes("Insumos"))
    assert.ok(categories.includes("Servicios externos"))
  })

  it("converts timestamps to Bolivia form fields and calculates filtered totals", () => {
    assert.deepEqual(getExpenseDateFields("2026-12-05T02:30:00.000Z"), {
      date: "2026-12-04",
      time: "22:30",
    })

    const expenses: MobileExpense[] = [
      { id: "expense-1", date: "2026-12-04T16:00:00.000Z", description: "Luz", amount: "25.5", category: "Servicios" },
      { id: "expense-2", date: "2026-11-28T16:00:00.000Z", description: "Agua", amount: 10, category: "Servicios" },
    ]
    assert.deepEqual(calculateExpenseStats(expenses), {
      count: 2,
      totalAmount: 35.5,
    })
  })

  it("matches local expenses against an inclusive date range in Bolivia", () => {
    assert.equal(matchesExpenseDateRange("2026-12-05T04:30:00.000Z", "2026-12-05", "2026-12-05"), true)
    assert.equal(matchesExpenseDateRange("2026-12-06T16:00:00.000Z", "2026-12-05", "2026-12-06"), true)
    assert.equal(matchesExpenseDateRange("2026-12-04T16:00:00.000Z", "2026-12-05", "2026-12-06"), false)
    assert.equal(matchesExpenseDateRange("2026-12-07T16:00:00.000Z", "2026-12-05", "2026-12-06"), false)
    assert.equal(matchesExpenseDateRange("invalid", "2026-12-05", "2026-12-06"), false)
    assert.equal(matchesExpenseDateRange("2026-12-04T16:00:00.000Z", null, null), true)
  })
})