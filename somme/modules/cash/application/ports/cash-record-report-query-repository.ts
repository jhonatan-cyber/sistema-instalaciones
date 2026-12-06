export interface CashRecordReportUserSummary {
  firstName?: string | null;
  lastName?: string | null;
}

export interface CashRecordReportCashRecord {
  date: Date;
  openingBalance: number;
  closingBalance: number;
  expectedBalance?: number;
  notes?: string | null;
  closedAt?: Date | null;
  user?: CashRecordReportUserSummary | null;
  branch?: { name?: string | null; address?: string | null } | null;
  closedByUser?: CashRecordReportUserSummary | null;
}

export interface CashRecordReportSale {
  paymentMethod?: string | null;
  total: number;
  date: Date;
  clientName?: string | null;
  client?: { firstName?: string | null; lastName?: string | null } | null;
  seller?: { firstName?: string | null; lastName?: string | null } | null;
}

export interface CashRecordReportAudit {
  action?: string;
  timestamp: Date;
  user?: CashRecordReportUserSummary | null;
  details?: unknown;
}

export interface CashRecordReportQueryRepository {
  getReportData(cashRecordId: string): Promise<{
    cashRecord: CashRecordReportCashRecord;
    sales: CashRecordReportSale[];
    audits: CashRecordReportAudit[];
  }>;
}
