import type { Branch } from "./common";
import type { User } from "./users";

export interface CashRecordMetadata {
  refunds?: Array<{
    amount?: number;
    timestamp?: string | Date;
    clientName?: string;
  }>;
  paymentMethods?: Record<
    string,
    { count?: number; total?: number; sales?: unknown[] }
  >;
  reclassifications?: Array<Record<string, unknown>>;
  cancelledSales?: { count?: number };
  expenseRecords?: { count?: number };
}

export interface CashRecord {
  id: string;
  cashCode?: string | null;
  date: Date | string;
  openingBalance: number;

  cashIncome: number;

  qrIncome?: number;

  cardIncome?: number;

  transferIncome?: number;

  cashExpenses: number;

  closingBalance: number;
  notes?: string | null;
  userId: string;
  user?: User;
  userName?: string;
  branchId?: string | null;
  branch?: Branch;
  branchName?: string;
  status: string;
  closedAt?: Date | string | null;
  closedByUserId?: string | null;
  metadata?: CashRecordMetadata | null;
}