import type { Branch } from "./common";
import type { Product } from "./products";
import type { Supplier } from "./suppliers";
import type { User } from "./users";

export interface PurchaseItem {
  id: string;
  purchaseId: string;
  productId: string;
  product?: Product;
  productName?: string;
  quantity: number;
  receivedQuantity?: number;
  price: number;
  subtotal: number;
}

export interface Purchase {
  id: string;
  date: Date | string;
  supplierId: string;
  supplier?: Supplier;
  supplierName?: string;
  buyerUserId: string;
  buyer?: User;
  buyerName?: string;
  branchId: string;
  branch?: Branch;
  items: PurchaseItem[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  notes?: string | null;
  status: string;
  createdAt: Date;
}
