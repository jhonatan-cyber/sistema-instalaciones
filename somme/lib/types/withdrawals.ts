import type { Branch } from "./common";
import type { Product } from "./products";
import type { User } from "./users";

export interface Withdrawal {
  id: string;
  date: Date | string;
  productId: string;
  product?: Product;
  productName?: string | null;
  productCode?: string | null;
  productUnit?: string | null;
  quantity: number;
  reason: string;
  notes?: string | null;
  userId: string;
  deliveredByUserId?: string | null;
  branch?: Branch | null;
  branchId?: string | null;
  branchName?: string | null;
  user?: User;
  userName?: string;
  deliveredByUser?: User | null;
  deliveredByName?: string | null;
  status: string;
  createdAt: Date;
}