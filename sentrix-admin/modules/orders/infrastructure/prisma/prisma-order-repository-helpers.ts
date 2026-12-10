import { randomInt } from "crypto";
import type {
  Prisma,
  StoreOrder,
  StoreOrderItem,
  StoreOrderPayment,
} from "@prisma/client";
import type {
  OrderItemResponse,
  OrderPaymentResponse,
  OrderResponse,
} from "../../application/ports/order-repository";

const STORE_ORDER_CODE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const STORE_ORDER_CODE_LENGTH = 8;
export const MAX_STORE_ORDER_CODE_ATTEMPTS = 10;

export function generateStoreOrderCode(): string {
  let code = "";

  for (let index = 0; index < STORE_ORDER_CODE_LENGTH; index += 1) {
    code +=
      STORE_ORDER_CODE_ALPHABET[randomInt(0, STORE_ORDER_CODE_ALPHABET.length)];
  }

  return code;
}

export const STORE_ORDER_INCLUDE = {
  items: { orderBy: { createdAt: "asc" as const } },
  payments: { orderBy: { createdAt: "desc" as const } },
} satisfies Prisma.StoreOrderInclude;

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function mapOrderItem(item: StoreOrderItem): OrderItemResponse {
  return {
    id: item.id,
    productId: item.productId,
    productCatalogId: item.productCatalogId,
    productCode: item.productCode,
    productName: item.productName,
    productPhoto: item.productPhoto,
    productPrice: Number(item.productPrice),
    quantity: item.quantity,
    subtotal: Number(item.subtotal),
    createdAt: item.createdAt,
  };
}

function mapOrderPayment(payment: StoreOrderPayment): OrderPaymentResponse {
  return {
    id: payment.id,
    provider: payment.provider,
    status: payment.status,
    verifiedBy: payment.verifiedBy,
    providerReference: payment.providerReference,
    amountExpected: Number(payment.amountExpected),
    amountPaid: payment.amountPaid == null ? null : Number(payment.amountPaid),
    qrExpiresAt: payment.qrExpiresAt,
    paidAt: payment.paidAt,
    createdAt: payment.createdAt,
  };
}

export function mapOrder(
  order: StoreOrder & {
    items: StoreOrderItem[];
    payments: StoreOrderPayment[];
  },
): OrderResponse {
  return {
    id: order.id,
    code: order.code,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    customerAddress: order.customerAddress,
    subtotal: Number(order.subtotal),
    tax: Number(order.tax),
    discount: Number(order.discount),
    total: Number(order.total),
    status: order.status,
    deliveryMethod: order.deliveryMethod,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paymentVerifiedBy: order.paymentVerifiedBy,
    paymentReference: order.paymentReference,
    paymentQrImageUrl: order.paymentQrImageUrl,
    voucherImageUrl: order.voucherImageUrl,
    paymentQrExpiresAt: order.paymentQrExpiresAt,
    paidAt: order.paidAt,
    notes: order.notes,
    paymentNotes: order.paymentNotes,
    source: order.source,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: order.items.map(mapOrderItem),
    payments: order.payments.map(mapOrderPayment),
  };
}

export function appendRegisteredByMetadata(
  notes: string | null | undefined,
  user: { id: string; firstName: string; lastName: string } | null,
): string | null {
  const base = (notes ?? "").trim();
  if (!user) return base || null;

  const userName = `${user.firstName} ${user.lastName}`.trim();
  const metadata = `[registered_by_id:${user.id}] [registered_by_name:${userName}]`;

  return base ? `${base} ${metadata}` : metadata;
}

export function parsePickupBranchIdFromNotes(
  notes: string | null | undefined,
): string | null {
  if (!notes) return null;
  const match = notes.match(/\[pickup_branch_id:([^\]]+)\]/i);
  return match?.[1]?.trim() || null;
}
