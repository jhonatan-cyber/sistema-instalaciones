import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { getCashRecordListBalances } from "./cash-record-view-model"

describe("getCashRecordListBalances", () => {
  it("uses the backend initial balance when openingBalance is not included", () => {
    assert.deepEqual(
      getCashRecordListBalances({
        id: "cash-2026-11-11",
        date: "2026-11-11",
        initialBalance: "200",
        closingBalance: "200",
        branchId: "branch-1",
      }),
      {
        openingBalance: 200,
        expectedBalance: 200,
        closingBalance: 200,
      },
    )
  })

  it("keeps opening, expected, and counted balances distinct", () => {
    assert.deepEqual(
      getCashRecordListBalances({
        id: "cash-1",
        date: "2026-11-03",
        openingBalance: "125",
        closingBalance: "200",
        branchId: "branch-1",
        cashIncome: "30",
        qrIncome: 15,
        cardIncome: 10,
        transferIncome: 5,
        cashExpenses: "20",
      }),
      {
        openingBalance: 125,
        expectedBalance: 165,
        closingBalance: 200,
      },
    )
  })
})