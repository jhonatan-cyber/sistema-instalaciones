/**
 * Order Repository Ports
 * Interface definitions for order data access
 */

import type { OrderInput } from "../../domain/order";

/* ============================================================================
 * Response Types
 * ============================================================================ */

export interface OrderItemResponse {
  id: string;
  productId: string | null;
  productCatalogId: string | null;
  productCode: string;
  productName: string;
  productPhoto: string | null;
  productPrice: number;
  quantity: number;
  subtotal: number;
  createdAt: Date;
}

export interface OrderPaymentResponse {
  id: string;
  provider: string;
  status: string;
  verifiedBy: string | null;
  providerReference: string | null;
  amountExpected: number;
  amountPaid: number | null;
  qrExpiresAt: Date | null;
  paidAt: Date | null;
  createdAt: Date;
}

export interface OrderResponse {
  id: string;
  code: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  customerAddress: string | null;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  status: string;
  deliveryMethod: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentVerifiedBy: string | null;
  paymentReference: string | null;
  paymentQrImageUrl: string | null;
  voucherImageUrl: string | null;
  paymentQrExpiresAt: Date | null;
  paidAt: Date | null;
  notes: string | null;
  paymentNotes: string | null;
  source: string;
  createdAt: Date;
  updatedAt: Date;
  items: OrderItemResponse[];
  payments: OrderPaymentResponse[];
}

/* ============================================================================
 * Admin Response Types (Raw SQL)
 * ============================================================================ */

export interface StoreOrderRow {
  id: string;
  code: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  customerAddress: string | null;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  status: string;
  deliveryMethod: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentVerifiedBy: string | null;
  paymentReference: string | null;
  paymentQrImageUrl: string | null;
  voucherImageUrl: string | null;
  paymentQrExpiresAt: Date | null;
  paidAt: Date | null;
  notes: string | null;
  paymentNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type StoreOrderBusinessStatus = "pending" | "completed" | "cancelled";

export interface StoreOrderItemRow {
  id: string;
  storeOrderId: string;
  productId: string | null;
  productCatalogId: string | null;
  productName: string;
  quantity: number;
  subtotal: number;
}

export interface StoreOrderPaymentRow {
  id: string;
  storeOrderId: string;
  provider: string;
  status: string;
  verifiedBy: string | null;
  providerReference: string | null;
  amountExpected: number;
  amountPaid: number | null;
  qrExpiresAt: Date | null;
  paidAt: Date | null;
  createdAt: Date;
}

export interface PaymentEmailEventRow {
  id: string;
  storeOrderId: string | null;
  fromAddress: string;
  subject: string;
  receivedAt: Date;
  parsedAmount: number | null;
  parsedReference: string | null;
  confidence: number | null;
  matchStatus: string;
}

/* ============================================================================
 * Repository Interfaces
 * ============================================================================ */

export interface CreateOrderRepository {
  create(input: OrderInput): Promise<OrderResponse>;
}

export interface GetOrderRepository {
  getById(id: string): Promise<OrderResponse | null>;
  getByCode(code: string): Promise<OrderResponse | null>;
}

export interface ListOrdersRepository {
  list(params: { status?: string | null; search?: string | null }): Promise<{
    orders: StoreOrderRow[];
    items: StoreOrderItemRow[];
    payments: StoreOrderPaymentRow[];
    emailEvents: PaymentEmailEventRow[];
  }>;
}

export interface UpdatePaymentStatusRepository {
  updatePaymentStatus(params: {
    orderId: string;
    userId: string;
    paymentStatus: string;
    paymentReference?: string | null;
    paymentNotes?: string | null;
    paymentMethod?: string | null;
    tax?: number | null;
    branchId?: string | null;
  }): Promise<{
    id: string;
    status: string;
    paymentStatus: string;
    paymentReference: string | null;
    paymentNotes: string | null;
    paymentVerifiedBy: string | null;
    paidAt: Date | null;
    paymentMethod: string;
    tax: number;
    total: number;
  }>;
}

export interface DeleteOrderRepository {
  delete(orderId: string): Promise<{
    id: string;
    code: string;
  }>;
}

export interface ProcessOrderRepository {
  process(params: {
    orderId: string;
    userId: string;
    branchId?: string | null;
    paymentMethod?: string | null;
    paymentReference?: string | null;
    paymentNotes?: string | null;
    tax?: number | null;
  }): Promise<{
    id: string;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    tax: number;
    total: number;
    paymentReference: string | null;
    paymentNotes: string | null;
    paidAt: Date | null;
  }>;
}
