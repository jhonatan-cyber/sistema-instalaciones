import { describe, expect, it } from "vitest"
import type { CashRecord } from "@/lib/types"
import {
  calculateCashStats,
  getCashEmptyMessage,
  paginateCashRecords,
} from "./cash-management-helpers"

const baseRecords: CashRecord[] = [
  {
    id: "cash-1",
    cashCode: "CAJ-001",
    date: "2026-04-20T10:00:00.000Z",
    openingBalance: 100,
    cashIncome: 350,
    cashExpenses: 80,
    closingBalance: 370,
    userId: "user-1",
    branchId: "branch-1",
    branchName: "Central",
    status: "open",
    metadata: {
      paymentMethods: {
        cash: { count: 2 },
        card: { count: 1 },
      },
      cancelledSales: { count: 1 },
      expenseRecords: { count: 2 },
    },
  },
  {
    id: "cash-2",
    cashCode: "CAJ-002",
    date: "2026-04-22T10:00:00.000Z",
    openingBalance: 200,
    cashIncome: 100,
    cashExpenses: 20,
    closingBalance: 280,
    userId: "user-2",
    branchId: "branch-2",
    branchName: "Norte",
    status: "closed",
    closedAt: "2026-04-22T20:00:00.000Z",
  },
]

describe("cash-management-helpers", () => {
  it("calculates aggregated stats from filtered records", () => {
    expect(calculateCashStats(baseRecords)).toEqual({
      totalRecords: 2,
      totalIncome: 450,
      totalExpense: 100,
      balance: 350,
      openCashes: 1,
      closedCashes: 1,
      totalSales: 3,
      totalCancelledSales: 1,
      totalExpenseRecords: 2,
    })
  })

  it("paginates records consistently", () => {
    const paginated = paginateCashRecords(baseRecords, 2, 1)
    expect(paginated).toEqual([baseRecords[1]])
  })

  it("builds the right empty message for filtered and unfiltered states", () => {
    expect(
      getCashEmptyMessage({
        search: "",
        branchFilter: "all",
        selectedDates: [],
      }),
    ).toBe("No hay registros de caja")

    expect(
      getCashEmptyMessage({
        search: "central",
        branchFilter: "all",
        selectedDates: [],
      }),
    ).toBe("No se encontraron registros con los filtros aplicados")
  })
})
