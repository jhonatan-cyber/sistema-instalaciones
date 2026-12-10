/**
 * Order Use Cases
 * Business logic for store orders
 */

import { OrderNotFoundError } from "../../domain/errors";
import type {
  GetOrderRepository,
  ListOrdersRepository,
  UpdatePaymentStatusRepository,
  ProcessOrderRepository,
  OrderResponse,
  StoreOrderRow,
  StoreOrderItemRow,
  StoreOrderPaymentRow,
  PaymentEmailEventRow,
} from "../ports/order-repository";

/* ============================================================================
 * Get Order Use Case
 * ============================================================================ */

export async function getOrder(
  prisma: GetOrderRepository,
  orderId: string,
): Promise<OrderResponse | null> {
  if (!orderId || typeof orderId !== "string") {
    throw new OrderNotFoundError();
  }

  // El id es una UUID, pero el flujo de seguimiento público usa el código
  // de 8 caracteres que recibe el cliente. Primero se intenta por id y, si no
  // existe, por código; así no se rompe la consulta interna por UUID.
  const byId = await prisma.getById(orderId);
  if (byId) {
    return byId;
  }

  const byCode = await prisma.getByCode(orderId);
  if (byCode) {
    return byCode;
  }

  throw new OrderNotFoundError();
}

/* ============================================================================
 * List Orders Use Case (Admin)
 * ============================================================================ */

export type ListOrdersParams = {
  paymentStatus?: string | null;
  search?: string | null;
};

export type ListOrdersResult = {
  orders: StoreOrderRow[];
  items: StoreOrderItemRow[];
  payments: StoreOrderPaymentRow[];
  emailEvents: PaymentEmailEventRow[];
};

export async function listOrders(
  prisma: ListOrdersRepository,
  params: ListOrdersParams,
): Promise<ListOrdersResult> {
  return prisma.list(params);
}

/* ============================================================================
 * Update Payment Status Use Case
 * ============================================================================ */

export type UpdatePaymentStatusParams = {
  orderId: string;
  userId: string;
  paymentStatus: string;
  paymentReference?: string | null;
  paymentNotes?: string | null;
  paymentMethod?: string | null;
  tax?: number | null;
  branchId?: string | null;
};

export type UpdatePaymentStatusResult = {
  id: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  tax: number;
  total: number;
  paymentReference: string | null;
  paymentNotes: string | null;
  paymentVerifiedBy: string | null;
  paidAt: Date | null;
};

export async function updatePaymentStatus(
  prisma: UpdatePaymentStatusRepository,
  params: UpdatePaymentStatusParams,
): Promise<UpdatePaymentStatusResult> {
  return prisma.updatePaymentStatus(params);
}

export type ProcessOrderParams = {
  orderId: string;
  userId: string;
  branchId?: string | null;
  paymentMethod?: string | null;
  paymentReference?: string | null;
  paymentNotes?: string | null;
  tax?: number | null;
};

export type ProcessOrderResult = {
  id: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  tax: number;
  total: number;
  paymentReference: string | null;
  paymentNotes: string | null;
  paidAt: Date | null;
};

export async function processOrder(
  repository: ProcessOrderRepository,
  params: ProcessOrderParams,
): Promise<ProcessOrderResult> {
  return repository.process(params);
}
