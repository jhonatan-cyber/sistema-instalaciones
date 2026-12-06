export type PaymentStatus =
  | "pending_payment"
  | "pending_qr"
  | "manual_review"
  | "email_detected"
  | "paid"
  | "expired"
  | "cancelled";

export type OrderBusinessStatus = "pending" | "completed" | "cancelled";

export interface StoreAdminOrder {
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
  businessStatus: OrderBusinessStatus;
  deliveryMethod: string;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  paymentReference: string | null;
  paidAt: string | null;
  notes?: string | null;
  paymentNotes: string | null;
  voucherImageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  itemsCount: number;
  items: Array<{
    id: string;
    productId: string;
    productCatalogId: string;
    productName: string;
    quantity: number;
    subtotal: number;
  }>;
  latestPayment: {
    id: string;
    provider: string;
    status: string;
    verifiedBy: string | null;
    providerReference: string | null;
    amountExpected: number;
    amountPaid: number | null;
    qrExpiresAt: string | null;
    paidAt: string | null;
    createdAt: string;
  } | null;
  latestEmailEvent: {
    id: string;
    fromAddress: string;
    subject: string;
    receivedAt: string;
    parsedAmount: number | null;
    parsedReference: string | null;
    confidence: number | null;
    matchStatus: string;
  } | null;
}

export interface OrdersResponse {
  data: StoreAdminOrder[];
  stats: Record<string, number>;
}

export const QUICK_ACTIONS = [
  { status: "manual_review" as PaymentStatus, label: "Revisión" },
  { status: "email_detected" as PaymentStatus, label: "Email" },
  { status: "paid" as PaymentStatus, label: "Pagar" },
] as const;

export const FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendientes" },
  { value: "completed", label: "Completados" },
  { value: "cancelled", label: "Cancelado" },
];
