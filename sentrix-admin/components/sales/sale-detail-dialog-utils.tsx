import { formatCurrency } from "@/lib/format-utils";
import type { Sale } from "@/lib/types";

const PAYMENT_LABEL: Record<string, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  qr: "QR",
  credito: "Crédito",
  cheque: "Cheque",
  mixto: "Mixto",
};

export function formatPaymentLabel(method: string) {
  return PAYMENT_LABEL[method.toLowerCase()] || method;
}

export function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isMixedPayment(sale: Sale) {
  return (
    sale.paymentMethod?.toLowerCase() === "mixto" ||
    (sale.payments?.length ?? 0) > 1
  );
}

export function PaymentMethodDisplay({ sale }: { sale: Sale }) {
  const hasSplit = sale.payments && sale.payments.length > 1;
  if (hasSplit) {
    return (
      <span className="font-medium">
        Mixto{" "}
        <span className="text-xs text-muted-foreground">
          (
          {sale
            .payments!.map(
              (p) =>
                `${formatPaymentLabel(p.method)} ${formatCurrency(p.amount)}`,
            )
            .join(" + ")}
          )
        </span>
      </span>
    );
  }
  if (sale.payments && sale.payments.length === 1) {
    return (
      <span className="font-medium capitalize">
        {formatPaymentLabel(sale.payments[0].method)}{" "}
        {formatCurrency(sale.payments[0].amount)}
      </span>
    );
  }
  return (
    <span className="font-medium capitalize">
      {formatPaymentLabel(sale.paymentMethod)}
    </span>
  );
}

export function getPaymentBreakdown(
  sale: Sale,
): { method: string; amount: number }[] {
  if (sale.payments && sale.payments.length > 0) return sale.payments;
  return [
    { method: sale.paymentMethod || "efectivo", amount: Number(sale.total) },
  ];
}

const PRICE_TYPE_LABEL: Record<string, string> = {
  installer: "Instalador",
  customer: "Cliente",
  custom: "Personalizado",
};

export function getPriceTypeLabel(priceType?: string | null): string | null {
  if (!priceType) return null;
  return PRICE_TYPE_LABEL[priceType] ?? null;
}

export function getSalePriceTypeLabel(items?: Sale["items"]): string | null {
  const types = new Set(
    (items ?? [])
      .map((item) => item.priceType)
      .filter((priceType): priceType is NonNullable<typeof priceType> =>
        Boolean(priceType),
      ),
  );
  if (types.size === 0) return "Sin registrar";
  if (items?.some((item) => !item.priceType)) return "Parcialmente registrado";
  if (types.size === 1) return getPriceTypeLabel([...types][0]);
  return "Mixto";
}

export function PriceTypeBadge({
  priceType,
}: {
  priceType?: string | null;
}) {
  const label = getPriceTypeLabel(priceType);
  if (!label) return null;
  return (
    <span className="mt-1 inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
      Precio {label}
    </span>
  );
}