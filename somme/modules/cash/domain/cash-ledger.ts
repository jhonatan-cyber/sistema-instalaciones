import { normalizePaymentMethod, resolveCashIncomeField } from "./cash-income";

export interface CashMovementForBalance {
  type?: string | null;
  direction: "IN" | "OUT" | string;
  amount: number;
  paymentMethod?: string | null;
  status?: string | null;
}

export interface LegacyCashRecordTotals {
  cashIncome?: number | null;
  qrIncome?: number | null;
  cardIncome?: number | null;
  transferIncome?: number | null;
  cashExpenses?: number | null;
}

export function calculateCashOnHand(
  openingBalance: number,
  cashSales: number,
  cashOutgoings: number,
) {
  return Number(openingBalance || 0) + Number(cashSales || 0) - Number(cashOutgoings || 0);
}

export function summarizeCashMovements(
  openingBalance: number,
  movements: CashMovementForBalance[],
) {
  const paymentTotals: Record<string, number> = {};
  let totalIncome = 0;
  let totalOutgoing = 0;

  for (const movement of movements) {
    if (movement.status && movement.status !== "posted") continue;
    const amount = Number(movement.amount);
    if (!Number.isFinite(amount) || amount < 0) continue;

    if (movement.direction === "IN") {
      const method = normalizePaymentMethod(movement.paymentMethod);
      paymentTotals[method] = (paymentTotals[method] || 0) + amount;
      totalIncome += amount;
    } else if (movement.direction === "OUT") {
      totalOutgoing += amount;
    }
  }

  return {
    paymentTotals,
    totalIncome,
    totalOutgoing,
    expectedBalance: openingBalance + totalIncome - totalOutgoing,
    cashIncome: paymentTotals.efectivo || 0,
    qrIncome: paymentTotals.qr || 0,
    cardIncome: paymentTotals.tarjeta || 0,
    transferIncome: paymentTotals.transferencia || 0,
    incomeFields: {
      cashIncome: paymentTotals.efectivo || 0,
      qrIncome: paymentTotals.qr || 0,
      cardIncome: paymentTotals.tarjeta || 0,
      transferIncome: paymentTotals.transferencia || 0,
    } as Record<ReturnType<typeof resolveCashIncomeField>, number>,
  };
}

/**
 * Uses the append-only ledger whenever the record has movements. Historical
 * records imported before the ledger existed retain their financial totals in
 * CashRecord, so an empty ledger must fall back to those values instead of
 * presenting every amount as zero.
 */
export function summarizeCashRecordFinancials(
  openingBalance: number,
  movements: CashMovementForBalance[],
  legacy: LegacyCashRecordTotals,
) {
  // Backfilled records contain aggregate `legacy_*` snapshots. If later
  // movements are appended, summing both sources duplicates amounts that were
  // already present in CashRecord. Those aggregate columns keep receiving the
  // same atomic increments, so they remain authoritative for mixed records.
  const hasLegacySnapshot = movements.some((movement) =>
    movement.type?.startsWith("legacy_"),
  );

  if (movements.length > 0 && !hasLegacySnapshot) {
    return { ...summarizeCashMovements(openingBalance, movements), source: "ledger" as const };
  }

  const legacyMovements: CashMovementForBalance[] = [
    { direction: "IN", amount: Number(legacy.cashIncome || 0), paymentMethod: "efectivo" },
    { direction: "IN", amount: Number(legacy.qrIncome || 0), paymentMethod: "qr" },
    { direction: "IN", amount: Number(legacy.cardIncome || 0), paymentMethod: "tarjeta" },
    { direction: "IN", amount: Number(legacy.transferIncome || 0), paymentMethod: "transferencia" },
    { direction: "OUT", amount: Number(legacy.cashExpenses || 0), paymentMethod: "efectivo" },
  ];

  return {
    ...summarizeCashMovements(openingBalance, legacyMovements),
    source: hasLegacySnapshot ? "legacy_mixed" as const : "legacy" as const,
  };
}
