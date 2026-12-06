import { allocateSalePayments, type SalePaymentInput } from "./cash-income";

export interface CashRecordReportSale {
  paymentMethod?: string | null;
  payments?: SalePaymentInput[] | null;
  total: number;
}

export interface CashRecordReportCashRecord {
  openingBalance: number;
  closingBalance: number;
  expectedBalance?: number;
}

export function summarizeCashRecordReport(
  cashRecord: CashRecordReportCashRecord,
  sales: CashRecordReportSale[],
) {
  const paymentTotals = sales.reduce(
    (acc, sale) => {
      for (const [method, amount] of Object.entries(
        allocateSalePayments(sale),
      )) {
        acc[method] = (acc[method] || 0) + amount;
      }
      return acc;
    },
    {} as Record<string, number>,
  );

  const totalSales = sales.reduce((sum, sale) => sum + sale.total, 0);
  const expectedCash = paymentTotals.efectivo || 0;
  const expectedTotal =
    cashRecord.expectedBalance ?? cashRecord.openingBalance + totalSales;
  const discrepancy = cashRecord.closingBalance - expectedTotal;

  return {
    paymentTotals,
    totalSales,
    expectedCash,
    expectedTotal,
    discrepancy,
  };
}
