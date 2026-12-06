import type { User } from "./users";

export interface Expense {
  id: string;
  date: Date | string;
  description: string;
  amount: number;
  category: string;
  responsibleUserId: string;
  responsible?: User;
  responsibleName?: string;
  branchId?: string | null;
  branchName?: string | null;
  notes?: string | null;
  createdAt: Date;
}