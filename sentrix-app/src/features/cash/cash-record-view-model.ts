import type { MobileCashRecord } from "../../types/mobile";

export function cashAmount(value: number | string | null | undefined) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

export function getCashRecordIncome(record: MobileCashRecord) {
  return (
    cashAmount(record.cashIncome) +
    cashAmount(record.qrIncome) +
    cashAmount(record.cardIncome) +
    cashAmount(record.transferIncome)
  );
}

export function getCashRecordListBalances(record: MobileCashRecord) {
  const openingBalance = cashAmount(
    record.openingBalance ?? record.initialBalance,
  );

  return {
    openingBalance,
    expectedBalance:
      openingBalance +
      getCashRecordIncome(record) -
      cashAmount(record.cashExpenses),
    closingBalance: cashAmount(record.closingBalance),
  };
}

export function getCashHistoryStats(cashRecords: MobileCashRecord[]) {
  return cashRecords.reduce(
    (stats, record) => ({
      totalIncome: stats.totalIncome + getCashRecordIncome(record),
      totalExpenses: stats.totalExpenses + cashAmount(record.cashExpenses),
    }),
    { totalIncome: 0, totalExpenses: 0 },
  );
}

export function parseCashCountInput(value: string) {
  const parsed = Number(value.replace(",", "."));
  return value.trim() && Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function parseCashWithdrawalAmount(value: string) {
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
