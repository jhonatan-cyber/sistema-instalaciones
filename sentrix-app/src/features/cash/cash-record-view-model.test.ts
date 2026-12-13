import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getCashHistoryStats,
  getCashRecordListBalances,
  parseCashCountInput,
  parseCashWithdrawalAmount,
} from "./cash-record-view-model";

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
    );
  });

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
    );
  });
});

describe("cash operation view model", () => {
  it("aggregates cash income and expenses for the history summary", () => {
    assert.deepEqual(
      getCashHistoryStats([
        {
          id: "cash-1",
          date: "2026-12-01",
          closingBalance: 0,
          branchId: "branch-1",
          cashIncome: "100",
          qrIncome: 25,
          cashExpenses: "10",
        },
        {
          id: "cash-2",
          date: "2026-12-02",
          closingBalance: 0,
          branchId: "branch-1",
          cardIncome: 50,
          cashExpenses: 5,
        },
      ]),
      { totalIncome: 175, totalExpenses: 15 },
    );
  });

  it("accepts non-negative final counts and rejects invalid values", () => {
    assert.equal(parseCashCountInput("125,50"), 125.5);
    assert.equal(parseCashCountInput("0"), 0);
    assert.equal(parseCashCountInput(""), null);
    assert.equal(parseCashCountInput("-1"), null);
    assert.equal(parseCashCountInput("invalid"), null);
  });

  it("requires a positive finite withdrawal amount", () => {
    assert.equal(parseCashWithdrawalAmount("12,50"), 12.5);
    assert.equal(parseCashWithdrawalAmount("0"), null);
    assert.equal(parseCashWithdrawalAmount("-1"), null);
    assert.equal(parseCashWithdrawalAmount("invalid"), null);
  });
});
