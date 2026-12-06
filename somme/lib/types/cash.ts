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
  /** @deprecated Usar ledger CashMovement. Mantenido para compatibilidad. */
  cashIncome: number;
  /** @deprecated Usar ledger CashMovement. Mantenido para compatibilidad. */
  qrIncome?: number;
  /** @deprecated Usar ledger CashMovement. Mantenido para compatibilidad. */
  cardIncome?: number;
  /** @deprecated Usar ledger CashMovement. Mantenido para compatibilidad. */
  transferIncome?: number;
  /** @deprecated Usar ledger CashMovement (totalOutgoing). Mantenido para compatibilidad. */
  cashExpenses: number;
  /** Para abiertas: expectedBalance del ledger. Para cerradas: saldo físico real. */
  closingBalance: number;
  notes?: string | null;
  userId: string;
  user?: User;
  userName?: string;
  branchId?: string | null;
  branch?: Branch;
  branchName?: string;
  status: string; // "open" o "closed"
  closedAt?: Date | string | null;
  closedByUserId?: string | null;
  metadata?: CashRecordMetadata | null;
}