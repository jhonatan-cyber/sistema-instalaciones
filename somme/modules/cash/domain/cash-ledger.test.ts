import { describe, expect, it } from "vitest";
import { calculateCashOnHand, summarizeCashMovements, summarizeCashRecordFinancials } from "./cash-ledger";

describe("calculateCashOnHand", () => {
  it("adds opening balance and cash sales, then subtracts cash outgoings", () => {
    expect(calculateCashOnHand(80, 3559, 20)).toBe(3619);
  });
});

describe("summarizeCashMovements", () => {
  it("calculates payment buckets and expected balance from posted movements", () => {
    expect(
      summarizeCashMovements(100, [
        { direction: "IN", amount: 80, paymentMethod: "efectivo" },
        { direction: "IN", amount: 20, paymentMethod: "qr" },
        { direction: "OUT", amount: 25, paymentMethod: "efectivo" },
      ]),
    ).toMatchObject({
      totalIncome: 100,
      totalOutgoing: 25,
      expectedBalance: 175,
      cashIncome: 80,
      qrIncome: 20,
    });
  });

  it("ignores non-posted, invalid, and negative movements", () => {
    expect(
      summarizeCashMovements(10, [
        { direction: "IN", amount: 100, paymentMethod: "qr", status: "voided" },
        { direction: "IN", amount: -5, paymentMethod: "qr" },
        { direction: "IN", amount: Number.NaN, paymentMethod: "qr" },
      ]).expectedBalance,
    ).toBe(10);
  });
});

describe("summarizeCashRecordFinancials", () => {
  const legacy = {
    cashIncome: 2880,
    qrIncome: 3168,
    cardIncome: 0,
    transferIncome: 0,
    cashExpenses: 20,
  };

  it("uses historical CashRecord totals when the ledger is empty", () => {
    expect(summarizeCashRecordFinancials(80, [], legacy)).toMatchObject({
      source: "legacy",
      cashIncome: 2880,
      qrIncome: 3168,
      totalIncome: 6048,
      totalOutgoing: 20,
      expectedBalance: 6108,
    });
  });

  it("keeps the ledger authoritative when at least one movement exists", () => {
    expect(summarizeCashRecordFinancials(80, [
      { direction: "IN", amount: 100, paymentMethod: "efectivo", status: "posted" },
    ], legacy)).toMatchObject({
      source: "ledger",
      cashIncome: 100,
      qrIncome: 0,
      totalIncome: 100,
      totalOutgoing: 0,
      expectedBalance: 180,
    });
  });

  it("uses current aggregate totals when legacy snapshots and new movements coexist", () => {
    expect(summarizeCashRecordFinancials(80, [
      { type: "legacy_income", direction: "IN", amount: 3425, paymentMethod: "efectivo" },
      { type: "sale", direction: "IN", amount: 450, paymentMethod: "qr" },
      { type: "sale", direction: "IN", amount: 584, paymentMethod: "efectivo" },
    ], {
      cashIncome: 3559,
      qrIncome: 4857,
      cashExpenses: 20,
    })).toMatchObject({
      source: "legacy_mixed",
      cashIncome: 3559,
      qrIncome: 4857,
      totalIncome: 8416,
      totalOutgoing: 20,
      expectedBalance: 8476,
    });
  });
});
