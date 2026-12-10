import type { Branch, Client } from "./common";
import type { Product } from "./products";
import type { User } from "./users";

export interface QuotationItem {
  id: string;
  quotationId: string;
  productId: string | null;
  productCatalogId?: string | null;
  productName?: string;
  product?: Product;
  productCatalog?: {
    id: string;
    name: string;
    code?: string;
    brand?: string;
    model?: string;
  };
  quantity: number;
  price: number;
  subtotal: number;
}

export interface Quotation {
  id: string;
  date: Date | string;
  clientId: string | null;
  client?: Client;
  clientName?: string;
  clientPhone?: string | null;
  clientAddress?: string | null;
  sellerUserId: string;
  seller?: User;
  sellerName?: string;
  items: QuotationItem[];
  subtotal: number;
  tax: number;
  discount: number;
  shippingCost?: number;
  installationCost?: number;
  iva?: number;
  installationDetail?: string | null;
  notes?: string | null;
  total: number;
  validUntil: Date | string;
  status: string;
  branchId?: string | null;
  branch?: Branch;
  branchName?: string;
  convertedToSaleId?: string | null;
  createdAt: Date;
}