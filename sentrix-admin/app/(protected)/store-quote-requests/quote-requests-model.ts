export type RawQuoteRequestStatus =
  | "new"
  | "in_progress"
  | "reviewing"
  | "quoted"
  | "contacted"
  | "closed"
  | "rejected";

export type QuoteRequestStatus = "new" | "in_progress" | "closed";

export interface QuoteRequestItem {
  id: string;
  productId: string | null;
  productCatalogId: string | null;
  productCode: string | null;
  productName: string;
  productPhoto: string | null;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  notes: string | null;
}

export interface QuoteRequestRecord {
  id: string;
  code: string;
  quotationId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  customerAddress: string | null;
  company: string | null;
  projectType: string;
  installationRequired: boolean;
  status: RawQuoteRequestStatus;
  source: string;
  notes: string | null;
  statusNotes: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: QuoteRequestItem[];
  processedBy: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
}

export interface QuoteRequestsResponse {
  data: QuoteRequestRecord[];
  stats: Record<string, number>;
}

export const STATUS_OPTIONS: Array<{
  value: QuoteRequestStatus | "all";
  label: string;
}> = [
  { value: "all", label: "Todos" },
  { value: "new", label: "Nueva" },
  { value: "in_progress", label: "En gestión" },
  { value: "closed", label: "Cerrada" },
];

export function normalizeStatus(
  status: RawQuoteRequestStatus,
): QuoteRequestStatus {
  if (status === "closed" || status === "rejected") return "closed";
  if (
    status === "in_progress" ||
    status === "reviewing" ||
    status === "quoted" ||
    status === "contacted"
  ) {
    return "in_progress";
  }

  return "new";
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: "BOB",
    minimumFractionDigits: 2,
  }).format(value);
}

export function formatDate(value: string | null) {
  if (!value) return "Sin dato";
  return new Intl.DateTimeFormat("es-BO", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatProjectType(value: string) {
  if (value === "residential") return "Residencial";
  if (value === "industrial") return "Industrial";
  return "Comercial";
}

export function getStatusMeta(
  status: RawQuoteRequestStatus | QuoteRequestStatus,
) {
  switch (normalizeStatus(status as RawQuoteRequestStatus)) {
    case "new":
      return {
        label: "Nueva",
        className: "border-sky-200 bg-sky-50 text-sky-700",
      };
    case "in_progress":
      return {
        label: "En gestión",
        className: "border-amber-200 bg-amber-50 text-amber-700",
      };
    case "closed":
    default:
      return {
        label: "Cerrada",
        className: "border-accent/40 bg-accent/20 text-primary",
      };
  }
}
