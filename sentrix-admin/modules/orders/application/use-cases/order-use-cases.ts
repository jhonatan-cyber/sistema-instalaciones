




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





export async function getOrder(
  prisma: GetOrderRepository,
  orderId: string,
): Promise<OrderResponse | null> {
  if (!orderId || typeof orderId !== "string") {
    throw new OrderNotFoundError();
  }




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
