import type { Branch } from "./common";
import type { Category } from "./categories";
import type { Supplier } from "./suppliers";

export interface Product {
  id: string;
  code: string;
  name: string;
  sn?: string | null;
  catalogProductId?: string | null;
  categoryId: string;
  parentId?: string | null;
  category?: Category;
  subcategoryId?: string | null;
  subcategory?: Category | null;
  active: boolean;
  purchasePrice: number;
  salePrice: number;
  installerPrice?: number;
  customerPrice?: number;
  stock: number;
  minimumStock: number;
  unit: string;
  supplierId?: string | null;
  supplier?: Supplier | null;
  branchId?: string | null;
  branch?: Branch | null;
  branchName?: string | null;
  brandId?: string | null;
  brand?: string | null;
  model?: string | null;
  nextArrivalDate?: string | Date | null;
  description?: string | null;
  photo?: string | null;
  photos?: string[];
  grouped?: boolean;
  totalStock?: number;
  branchCount?: number;
  activeBranchCount?: number;
  lowStockBranchCount?: number;
  branchProducts?: Product[];
  createdByUserId?: string | null;
  createdByName?: string | null;
  createdAt: Date;
}

export interface ProductHistoryEntry {
  id: string;
  occurredAt: string;
  sourceType: "stock_entry" | "withdrawal" | "transfer" | "purchase" | "sale" | "vehicle_movement" | "activity_log";
  direction: "in" | "out" | "neutral";
  quantity: number;
  stockBefore?: number | null;
  stockAfter?: number | null;
  title: string;
  detail?: string;
  branchName?: string | null;
  actorName?: string | null;
  referenceId?: string;
}
