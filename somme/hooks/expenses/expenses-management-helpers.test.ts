import { describe, expect, it } from "vitest"
import type { Expense } from "@/lib/types"
import {
  calculateExpenseStats,
  getExpensesEmptyMessage,
  paginateExpenses,
} from "./expenses-management-helpers"

const baseExpenses: Expense[] = [
  {
    id: "exp-1",
    description: "Combustible",
    category: "Transporte",
    amount: 100,
    date: "2026-04-20T10:00:00.000Z",
    responsibleUserId: "user-1",
    branchId: "branch-1",
    createdAt: new Date("2026-04-20T10:00:00.000Z"),
  },
  {
    id: "exp-2",
    description: "Papeleria",
    category: "Oficina",
    amount: 50,
    date: "2026-03-15T10:00:00.000Z",
    responsibleUserId: "user-2",
    branchId: "branch-1",
    notes: "Reposicion",
    createdAt: new Date("2026-03-15T10:00:00.000Z"),
  },
]

describe("expenses-management-helpers", () => {
  it("calculates aggregate expense stats", () => {
    const stats = calculateExpenseStats(baseExpenses)

    expect(stats.total).toBe(2)
    expect(stats.totalAmount).toBe(150)
    expect(stats.thisMonth).toBeGreaterThanOrEqual(0)
    expect(stats.lastMonth).toBeGreaterThanOrEqual(0)
  })

  it("paginates expenses", () => {
    expect(paginateExpenses(baseExpenses, 2, 1)).toEqual([baseExpenses[1]])
  })

  it("builds empty messages depending on filters", () => {
    expect(
      getExpensesEmptyMessage({
        search: "",
        categoryFilter: "all",
        dateFilter: "all",
      }),
    ).toBe("No hay gastos registrados")

    expect(
      getExpensesEmptyMessage({
        search: "fuel",
        categoryFilter: "all",
        dateFilter: "all",
      }),
    ).toBe("No se encontraron gastos con los filtros aplicados")
  })
})
