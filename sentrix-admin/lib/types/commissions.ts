import type { Sale } from "./sales";
import type { User } from "./users";

export interface Commission {
  id: string;
  sellerId: string;
  seller?: User;
  sellerName?: string;
  saleId: string;
  sale?: Sale;
  amount: number;
  percentage: number;
  date: Date | string;
  status: string;
}