import { toast } from "sonner";
import type { PaymentStatus, OrderBusinessStatus, StoreAdminOrder } from "./types";

export function normalizeOrder(order: StoreAdminOrder): StoreAdminOrder {
  return {
    ...order,
    items: Array.isArray(order.items) ? order.items : [],
  };
}

// ponytail: local wrappers preserve 2-decimal and null-handling behavior
export function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: "BOB",
    minimumFractionDigits: 2,
  }).format(value);
}

export function formatDate(value: string | null) {
  if (!value) {
    return "Sin dato";
  }

  return new Intl.DateTimeFormat("es-BO", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatPercent(value: number) {
  return `${new Intl.NumberFormat("es-BO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

export function getPaymentStatusMeta(status: PaymentStatus) {
  switch (status) {
    case "paid":
      return {
        label: "Pagado",
        variant: "default" as const,
        className: "bg-emerald-600 hover:bg-emerald-600",
      };
    case "manual_review":
      return {
        label: "Revision manual",
        variant: "secondary" as const,
        className: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
      };
    case "email_detected":
      return {
        label: "Correo detectado",
        variant: "secondary" as const,
        className: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
      };
    case "expired":
      return {
        label: "Vencido",
        variant: "outline" as const,
        className: "border-orange-500 text-orange-600 dark:text-orange-300",
      };
    case "cancelled":
      return {
        label: "Cancelado",
        variant: "destructive" as const,
        className: "",
      };
    case "pending_qr":
      return {
        label: "QR por generar",
        variant: "outline" as const,
        className: "border-violet-500 text-violet-600 dark:text-violet-300",
      };
    case "pending_payment":
    default:
      return {
        label: "Pendiente",
        variant: "outline" as const,
        className: "border-slate-500 text-slate-600 dark:text-slate-300",
      };
  }
}

export function getBusinessStatusMeta(status: OrderBusinessStatus) {
  switch (status) {
    case "completed":
      return {
        label: "Completado",
        variant: "default" as const,
        className: "bg-emerald-600 hover:bg-emerald-600",
      };
    case "cancelled":
      return {
        label: "Cancelado",
        variant: "destructive" as const,
        className: "",
      };
    case "pending":
    default:
      return {
        label: "Pendiente",
        variant: "outline" as const,
        className: "border-amber-500 text-amber-600 dark:text-amber-300",
      };
  }
}

export function parsePickupBranchId(notes?: string | null) {
  if (!notes) return null;
  const match = notes.match(/\[pickup_branch_id:([^\]]+)\]/i);
  return match?.[1]?.trim() || null;
}

export function parsePickupBranchName(notes?: string | null) {
  if (!notes) return null;
  const match = notes.match(/\[pickup_branch_name:([^\]]+)\]/i);
  return match?.[1]?.trim() || null;
}

export function buildWhatsAppUrl(phone: string | null | undefined, message?: string) {
  if (!phone) return null;
  const normalizedPhone = phone.replace(/[^\d]/g, "");
  if (!normalizedPhone) return null;
  const text = message?.trim() || "";
  return `https://wa.me/${normalizedPhone}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function truncateText(text: string, max = 24) {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

export function buildOrderTextTable(items: StoreAdminOrder["items"]) {
  const lines = [
    "No  Producto                  Cant  Subtotal",
    "--- ------------------------ ----- ---------",
  ];

  items.forEach((item, index) => {
    const no = String(index + 1).padEnd(3, " ");
    const name = truncateText(item.productName, 24).padEnd(24, " ");
    const qty = String(item.quantity).padStart(5, " ");
    const subtotal = formatCurrency(item.subtotal).padStart(9, " ");
    lines.push(`${no} ${name} ${qty} ${subtotal}`);
  });

  return lines.join("\n");
}

export function buildOrderWhatsAppMessage(order: Pick<
  StoreAdminOrder,
  "customerName" | "code" | "items" | "total" | "deliveryMethod" | "customerAddress"
>) {
  const greeting = `Hola ${order.customerName}, te contactamos por tu pedido ${order.code} de SOMME TECHNOLOGY.`;
  const intro = "Gracias por confiar en nosotros. Te compartimos el detalle:";
  const items =
    (order.items ?? []).length > 0
      ? buildOrderTextTable(order.items ?? [])
      : "Sin detalle de productos.";
  const delivery =
    order.deliveryMethod === "delivery"
      ? `Modalidad: Envio a domicilio${order.customerAddress ? ` (${order.customerAddress})` : ""}. Costo de envio a coordinar.`
      : "Modalidad: Recojo en sucursal.";
  const total = `Total: ${formatCurrency(order.total)}.`;
  const closing = "Quedamos atentos para coordinar la entrega. Saludos, equipo SOMME TECHNOLOGY.";

  return [greeting, "", intro, items, "", delivery, total, "", closing].join("\n");
}

export function buildOrderCancellationWhatsAppMessage(order: Pick<
  StoreAdminOrder,
  "customerName" | "code" | "deliveryMethod" | "voucherImageUrl" | "paymentStatus"
>) {
  const greeting = `Hola ${order.customerName}, te contactamos por tu pedido ${order.code} de SOMME TECHNOLOGY.`;
  const cancelled =
    "Lamentamos informarte que tuvimos que cancelar tu pedido porque, al momento de prepararlo, no contábamos con stock disponible.";
  const hasVoucher = Boolean(order.voucherImageUrl);

  const refundMessage = hasVoucher
    ? "Para ayudarte cuanto antes, por favor envíanos tu QR o número de cuenta bancaria y así realizarte la devolución del pago."
    : "No registramos baucher de pago en este pedido. Si ya realizaste el pago, por favor envíanos tu comprobante para revisarlo de inmediato.";

  const closing =
    "Te pedimos disculpas por el inconveniente y agradecemos tu comprensión. Quedamos atentos para ayudarte.";
  return [greeting, "", cancelled, refundMessage, "", closing].join("\n");
}

export function openOrderPdf(order: StoreAdminOrder) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    toast.error("No se pudo abrir la ventana de impresion.");
    return;
  }

  const rows = (order.items ?? [])
    .map(
      (item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(item.productName)}</td>
        <td style="text-align:center;">${item.quantity}</td>
        <td style="text-align:right;">${escapeHtml(formatCurrency(item.subtotal / Math.max(item.quantity, 1)))}</td>
        <td style="text-align:right;">${escapeHtml(formatCurrency(item.subtotal))}</td>
      </tr>`,
    )
    .join("");
  const logoUrl = `${window.location.origin}/img/logo.webp`;

  const html = `
  <html>
  <head>
    <title>Pedido ${escapeHtml(order.code)}</title>
    <style>
      body { font-family: Arial, sans-serif; color: #111; margin: 24px; }
      .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
      .header-top { display: flex; align-items: center; gap: 12px; }
      .logo { width: 48px; height: 48px; object-fit: contain; }
      .brand { font-size: 20px; font-weight: 700; color: #0f172a; }
      .muted { color: #475569; font-size: 12px; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 12px 0 16px; }
      .card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px; }
      table { width: 100%; border-collapse: collapse; margin-top: 8px; }
      th, td { border: 1px solid #cbd5e1; padding: 8px; font-size: 12px; }
      th { background: #f8fafc; text-align: left; }
      .totals { margin-top: 14px; width: 320px; margin-left: auto; }
      .totals div { display: flex; justify-content: space-between; padding: 4px 0; font-size: 13px; }
      .total { border-top: 1px solid #cbd5e1; padding-top: 8px; font-size: 15px; font-weight: 700; }
    </style>
  </head>
  <body>
    <div class="header">
      <div class="header-top">
        <img src="${escapeHtml(logoUrl)}" alt="Logo SOMME TECHNOLOGY" class="logo" />
        <div>
          <div class="brand">SOMME TECHNOLOGY</div>
          <div class="muted">Detalle de pedido ${escapeHtml(order.code)}</div>
        </div>
      </div>
    </div>
    <div class="grid">
      <div class="card">
        <div><strong>Cliente:</strong> ${escapeHtml(order.customerName)}</div>
        <div><strong>Telefono:</strong> ${escapeHtml(order.customerPhone || "Sin telefono")}</div>
        <div><strong>Email:</strong> ${escapeHtml(order.customerEmail || "Sin email")}</div>
      </div>
      <div class="card">
        <div><strong>Fecha:</strong> ${escapeHtml(formatDate(order.createdAt))}</div>
        <div><strong>Entrega:</strong> ${order.deliveryMethod === "delivery" ? "Envio a domicilio" : "Recojo en sucursal"}</div>
        <div><strong>Estado:</strong> ${escapeHtml(getBusinessStatusMeta(order.businessStatus).label)}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:40px;">#</th>
          <th>Producto</th>
          <th style="width:70px; text-align:center;">Cant.</th>
          <th style="width:120px; text-align:right;">P. Unitario</th>
          <th style="width:120px; text-align:right;">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${rows || '<tr><td colspan="5" style="text-align:center;">Sin productos</td></tr>'}
      </tbody>
    </table>
    <div class="totals">
      <div><span>Subtotal</span><span>${escapeHtml(formatCurrency(order.subtotal))}</span></div>
      <div><span>Envio</span><span>${escapeHtml(order.deliveryMethod === "delivery" ? "A coordinar" : formatCurrency(order.tax))}</span></div>
      <div><span>Descuento</span><span>-${escapeHtml(formatCurrency(order.discount))}</span></div>
      <div class="total"><span>Total</span><span>${escapeHtml(formatCurrency(order.total))}</span></div>
    </div>
    <script>
      window.onload = () => { window.print(); };
    </script>
  </body>
  </html>`;

  printWindow.document.write(html);
  printWindow.document.close();
}

export function isPartialDelivery(order: Pick<StoreAdminOrder, "paymentNotes">) {
  const notes = order.paymentNotes ?? "";
  return notes.toLowerCase().includes("entrega parcial por falta de stock");
}

export function isNotDeliveredByStock(order: Pick<StoreAdminOrder, "paymentNotes">) {
  const notes = (order.paymentNotes ?? "").toLowerCase();
  return (
    notes.includes("no entregado por falta de stock") ||
    notes.includes("no hay stock disponible")
  );
}

export function parseDeliveryDifferences(order: Pick<StoreAdminOrder, "paymentNotes">) {
  const notes = order.paymentNotes ?? "";
  const marker = "Entrega parcial por falta de stock:";
  const markerIndex = notes.indexOf(marker);
  if (markerIndex === -1) {
    return { partial: [] as Array<{ productName: string; requested: number; delivered: number }>, notDelivered: [] as string[] };
  }

  const afterMarker = notes.slice(markerIndex + marker.length);
  const rawBlock = afterMarker.split(".")[0] ?? "";
  const rawItems = rawBlock
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);

  const partial: Array<{ productName: string; requested: number; delivered: number }> = [];
  const notDelivered: string[] = [];

  for (const rawItem of rawItems) {
    const match = rawItem.match(/^(.*?):\s*solicitado\s*(\d+),\s*entregado\s*(\d+)/i);
    if (match) {
      const productName = match[1]?.trim() || "Producto";
      const requested = Number(match[2] ?? 0);
      const delivered = Number(match[3] ?? 0);
      if (delivered <= 0) {
        notDelivered.push(productName);
      } else if (delivered < requested) {
        partial.push({ productName, requested, delivered });
      }
      continue;
    }

    const sinStock = rawItem.match(/^(.*?):\s*sin stock$/i);
    if (sinStock) {
      const productName = sinStock[1]?.trim() || "Producto";
      notDelivered.push(productName);
    }
  }

  return { partial, notDelivered };
}
