"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ModalLayout } from "@/components/ui/modal-layout";
import { useReactToPrint } from "react-to-print";
import { Button } from "@/components/ui/button";
import {
  Printer,
  Download,
  User,
  Calendar,
  CreditCard,
  Package,
  Wrench,
  FileText,
  RotateCcw,
  CopyPlus,
  Share2,
} from "lucide-react";
import { formatCurrency, formatDate, formatTime } from "@/lib/format-utils";
import type { Sale } from "@/lib/types";
import { toast } from "sonner";
import { SaleRefundDialog } from "./sale-refund-dialog";
import { apiFetchJson } from "@/lib/api-config";

const PAYMENT_LABEL: Record<string, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  qr: "QR",
  credito: "Crédito",
  cheque: "Cheque",
  mixto: "Mixto",
};

function formatPaymentLabel(method: string) {
  return PAYMENT_LABEL[method.toLowerCase()] || method;
}

function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isMixedPayment(sale: Sale) {
  return (
    sale.paymentMethod?.toLowerCase() === "mixto" ||
    (sale.payments?.length ?? 0) > 1
  );
}

// Muestra el método de pago con desglose cuando la venta tiene pagos divididos
function PaymentMethodDisplay({ sale }: { sale: Sale }) {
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

function getPaymentBreakdown(sale: Sale): { method: string; amount: number }[] {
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

function getPriceTypeLabel(priceType?: string | null): string | null {
  if (!priceType) return null;
  return PRICE_TYPE_LABEL[priceType] ?? null;
}

// Deriva el tipo de venta (instalador / cliente / mixto) desde los items
function getSalePriceTypeLabel(items?: Sale["items"]): string | null {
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

function PriceTypeBadge({ priceType }: { priceType?: string | null }) {
  const label = getPriceTypeLabel(priceType);
  if (!label) return null;
  return (
    <span className="mt-1 inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
      Precio {label}
    </span>
  );
}

interface SaleDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sale: Sale | null;
}

export function SaleDetailDialog({
  open,
  onOpenChange,
  sale: selectedSale,
}: SaleDetailDialogProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [isPrinting, setIsPrinting] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [freshSale, setFreshSale] = useState<Sale | null>(null);
  const sale = freshSale ?? selectedSale;
  const salePriceTypeLabel = getSalePriceTypeLabel(sale?.items);

  useEffect(() => {
    if (!open || !selectedSale?.id) {
      setFreshSale(null);
      return;
    }

    const controller = new AbortController();
    setFreshSale(null);
    apiFetchJson<Sale>(`/api/sales/${encodeURIComponent(selectedSale.id)}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(setFreshSale)
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
      });

    return () => controller.abort();
  }, [open, selectedSale?.id]);

  const handleShare = async () => {
    if (!sale) return;
    const text = `Venta ${sale.id.slice(-8)} · ${sale.clientName || "Cliente no registrado"} · ${formatCurrency(sale.total)}`;
    const shareData = {
      title: `Comprobante de venta ${sale.id.slice(-8)}`,
      text,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(text);
      toast.success("Resumen del comprobante copiado");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("No se pudo compartir el comprobante");
    }
  };

  const handlePrint = useReactToPrint({
    // @ts-expect-error - react-to-print v3 uses contentRef but types might be mismatching
    contentRef: printRef,
  });

  const handleDownloadPDF = async () => {
    if (!sale) return;

    try {
      toast.loading("Generando PDF...");

      // Dynamic import de librerías pesadas
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import("jspdf"),
        import("html2canvas"),
      ]);

      // Crear un iframe temporal para aislar los estilos
      const iframe = document.createElement("iframe");
      iframe.style.position = "absolute";
      iframe.style.top = "-9999px";
      iframe.style.left = "0";
      iframe.style.width = "210mm";
      iframe.style.minHeight = "297mm";
      iframe.style.border = "none";
      document.body.appendChild(iframe);

      // Esperar a que el iframe esté listo
      const iframeDoc = iframe.contentWindow?.document;
      if (!iframeDoc) {
        throw new Error("No se pudo crear el iframe para generar el PDF");
      }

      // Escribir contenido en el iframe
      const content = createPDFContent(sale);
      const styles = getPDFStyles();

      iframeDoc.open();
      iframeDoc.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <style>
                        /* Reset básico */
                        * { box-sizing: border-box; }
                        body { margin: 0; padding: 0; background: white; }
                        
                        /* Estilos del PDF */
                        ${styles}
                        
                        /* Contenedor principal */
                        .pdf-container {
                            padding: 20px;
                            background: white;
                            width: 100%;
                        }
                    </style>
                </head>
                <body>
                    ${content}
                </body>
                </html>
            `);
      iframeDoc.close();

      // Esperar a que se carguen las imágenes dentro del iframe
      const images = iframeDoc.querySelectorAll("img");
      await Promise.all(
        Array.from(images).map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        }),
      );

      // Pequeño delay extra
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Generar canvas desde el body del iframe
      const canvas = await html2canvas(iframeDoc.body, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: 794,
      });

      // Generar PDF
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`Venta-${sale.id.slice(-8)}.pdf`);

      // Limpieza
      document.body.removeChild(iframe);
      toast.dismiss();
      toast.success("PDF descargado correctamente");
    } catch (error) {
      toast.dismiss();
      toast.error("Error al generar el PDF");
    }
  };

  if (!sale) return null;

  // Estilos seguros para PDF (hexadecimales)
  const pdfStyles = {
    "--background": "#ffffff",
    "--foreground": "#0f172a",
    "--card": "#ffffff",
    "--card-foreground": "#0f172a",
    "--popover": "#ffffff",
    "--popover-foreground": "#0f172a",
    "--primary": "#0f172a",
    "--primary-foreground": "#f8fafc",
    "--secondary": "#f1f5f9",
    "--secondary-foreground": "#0f172a",
    "--muted": "#f1f5f9",
    "--muted-foreground": "#64748b",
    "--accent": "#f1f5f9",
    "--accent-foreground": "#0f172a",
    "--destructive": "#ef4444",
    "--destructive-foreground": "#f8fafc",
    "--border": "#e2e8f0",
    "--input": "#e2e8f0",
    "--ring": "#0f172a",
    "--radius": "0.5rem",
  } as React.CSSProperties;

  // Verificar si algún producto tiene marca o modelo
  const hasBrand = sale.items?.some((item) => item.product?.brand);
  const hasModel = sale.items?.some((item) => item.product?.model);

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      dataModal="sale-detail"
      closeOnClickOutside={true}
      closeOnEscape={true}
      title="Detalle Venta"
      description={`Código: ${sale.id}`}
      icon={<FileText className="h-5 w-5" />}
      maxWidth="4xl"
      headerColor="primary"
      actions={[
        {
          label: "Duplicar",
          onClick: () => {
            onOpenChange(false);
            router.push(`/sales/new?duplicate=${encodeURIComponent(sale.id)}`);
          },
          variant: "outline",
          icon: <CopyPlus className="h-4 w-4" />,
          className: "rounded-full flex-1 sm:flex-none",
        },
        {
          label: "Compartir",
          onClick: handleShare,
          variant: "outline",
          icon: <Share2 className="h-4 w-4" />,
          className: "rounded-full flex-1 sm:flex-none",
        },
        {
          label: "Devolver",
          onClick: () => setRefundOpen(true),
          variant: "outline",
          icon: <RotateCcw className="h-4 w-4" />,
          className: "rounded-full flex-1 sm:flex-none",
        },
        {
          label: "PDF",
          onClick: handleDownloadPDF,
          variant: "secondary",
          className: "rounded-full flex-1 sm:flex-none",
        },
        {
          label: "Imprimir",
          onClick: handlePrint,
          variant: "secondary",
          className: "rounded-full flex-1 sm:flex-none",
        },
        {
          label: "Cerrar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          className: "rounded-full px-8 w-full sm:w-auto",
        },
      ]}
    >
      <SaleRefundDialog
        open={refundOpen}
        onOpenChange={setRefundOpen}
        sale={sale}
      />
      <div className="space-y-6">
        {/* Vista en pantalla - NO se imprime */}
        <div className="print:hidden space-y-6">
          {/* Información General */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Información General
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-3">
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Cliente</span>
                <span className="font-medium">{sale.clientName}</span>
              </div>
              {salePriceTypeLabel && (
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="text-sm text-muted-foreground">
                    Tipo de Venta
                  </span>
                  <span className="font-medium">{salePriceTypeLabel}</span>
                </div>
              )}
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Vendedor</span>
                <span className="font-medium">{sale.sellerName || "N/A"}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Sucursal</span>
                <span className="font-medium">
                  {sale.branchName || "Sin sucursal"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">
                  Fecha y Hora
                </span>
                <span className="font-medium">
                  {formatDate(sale.date)} - {formatTime(sale.date)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">
                  Método de Pago
                </span>
                <PaymentMethodDisplay sale={sale} />
              </div>
            </div>
          </div>

          {/* Detalle de Pagos — montos por método */}
          {isMixedPayment(sale) && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Detalle de Pagos
              </h3>
              <div className="rounded-lg border bg-card overflow-hidden">
                <div className="grid grid-cols-2 bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  <span>Método</span>
                  <span className="text-right">Monto</span>
                </div>
                {getPaymentBreakdown(sale).map((p, idx) => (
                  <div
                    key={`${p.method}-${idx}`}
                    className="flex items-center justify-between px-4 py-2.5 border-t text-sm"
                  >
                    <span className="font-medium capitalize">
                      {formatPaymentLabel(p.method)}
                    </span>
                    <span className="font-semibold">
                      {formatCurrency(p.amount)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between px-4 py-2.5 border-t bg-muted/20 font-semibold">
                  <span>Total</span>
                  <span>{formatCurrency(sale.total)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Información del Instalador */}
          {sale.installer && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Wrench className="h-5 w-5" />
                Información de Instalación
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-3">
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="text-sm text-muted-foreground">
                    Instalador
                  </span>
                  <span className="font-medium">
                    {sale.installer.firstName} {sale.installer.lastName}
                  </span>
                </div>
                {sale.installer.phone && (
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm text-muted-foreground">
                      Teléfono
                    </span>
                    <span className="font-medium">{sale.installer.phone}</span>
                  </div>
                )}
                {sale.installerCommission !== undefined && (
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm text-muted-foreground">
                      Comisión
                    </span>
                    <span className="font-medium">
                      {formatCurrency(sale.installerCommission)}
                    </span>
                  </div>
                )}
                {sale.installationScheduledAt && (
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm text-muted-foreground">
                      Fecha Programada
                    </span>
                    <span className="font-medium">
                      {formatDate(sale.installationScheduledAt)} -{" "}
                      {new Date(
                        sale.installationScheduledAt,
                      ).toLocaleTimeString("es-ES", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Instalación Pendiente */}
          {sale.installationCost > 0 && !sale.installer && (
            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
              <div className="flex items-start gap-3">
                <Wrench className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-yellow-900">
                    Instalación Pendiente
                  </h4>
                  <p className="text-sm text-yellow-800 mt-1">
                    Esta venta incluye instalación pero aún no tiene instalador
                    asignado.
                  </p>
                  <p className="text-sm font-semibold text-yellow-900 mt-2">
                    Costo: {formatCurrency(sale.installationCost)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Productos */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Package className="h-5 w-5" />
              Productos
            </h3>

            {/* Vista de tabla para desktop */}
            <div className="hidden sm:block border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px]">
                  <thead className="bg-muted">
                    <tr>
                      <th className="text-left p-2 sm:p-3 text-xs sm:text-sm font-semibold">
                        Producto
                      </th>
                      {hasBrand && (
                        <th className="text-left p-2 sm:p-3 text-xs sm:text-sm font-semibold">
                          Marca
                        </th>
                      )}
                      {hasModel && (
                        <th className="text-left p-2 sm:p-3 text-xs sm:text-sm font-semibold">
                          Modelo
                        </th>
                      )}
                      <th className="text-right p-2 sm:p-3 text-xs sm:text-sm font-semibold">
                        Cant.
                      </th>
                      <th className="text-right p-2 sm:p-3 text-xs sm:text-sm font-semibold">
                        Precio
                      </th>
                      <th className="text-right p-2 sm:p-3 text-xs sm:text-sm font-semibold">
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {sale.items?.map((item, index) => (
                      <tr key={index} className="hover:bg-muted/50">
                        <td className="p-2 sm:p-3 text-xs sm:text-sm">
                          <div>{item.product?.name || `Producto ${item.productId}`}</div>
                          {(item as { serialNumbers?: string[] }).serialNumbers?.length ? (
                            <div className="text-[11px] text-muted-foreground mt-1 break-all">
                              S/N: {(item as { serialNumbers?: string[] }).serialNumbers!.join(", ")}
                            </div>
                          ) : null}
                          <PriceTypeBadge priceType={item.priceType} />
                        </td>
                        {hasBrand && (
                          <td className="p-2 sm:p-3 text-xs sm:text-sm text-muted-foreground">
                            {item.product?.brand || "-"}
                          </td>
                        )}
                        {hasModel && (
                          <td className="p-2 sm:p-3 text-xs sm:text-sm text-muted-foreground">
                            {item.product?.model || "-"}
                          </td>
                        )}
                        <td className="p-2 sm:p-3 text-xs sm:text-sm text-right">
                          {item.quantity}
                        </td>
                        <td className="p-2 sm:p-3 text-xs sm:text-sm text-right">
                          {formatCurrency(item.price)}
                        </td>
                        <td className="p-2 sm:p-3 text-xs sm:text-sm text-right font-semibold">
                          {formatCurrency(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Vista de cards para móvil */}
            <div className="sm:hidden space-y-3">
              {sale.items?.map((item, index) => (
                <div key={index} className="border rounded-lg p-3 bg-card">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm leading-tight">
                          {item.product?.name || `Producto ${item.productId}`}
                        </h4>
                        {(item as { serialNumbers?: string[] }).serialNumbers?.length ? (
                          <p className="text-[11px] text-muted-foreground mt-1 break-all">
                            S/N: {(item as { serialNumbers?: string[] }).serialNumbers!.join(", ")}
                          </p>
                        ) : null}
                        <PriceTypeBadge priceType={item.priceType} />
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold">
                          {formatCurrency(item.subtotal)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Subtotal
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {hasBrand && item.product?.brand && (
                        <div>
                          <span className="text-muted-foreground">Marca:</span>
                          <span className="ml-1 font-medium">
                            {item.product.brand}
                          </span>
                        </div>
                      )}
                      {hasModel && item.product?.model && (
                        <div>
                          <span className="text-muted-foreground">Modelo:</span>
                          <span className="ml-1 font-medium">
                            {item.product.model}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t">
                      <div className="flex items-center gap-4 text-xs">
                        <div>
                          <span className="text-muted-foreground">
                            Cantidad:
                          </span>
                          <span className="ml-1 font-medium">
                            {item.quantity}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Precio:</span>
                          <span className="ml-1 font-medium">
                            {formatCurrency(item.price)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totales */}
          <div className="flex justify-end mt-6">
            <div className="w-full sm:w-96 space-y-2 border-t pt-4">
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="text-muted-foreground">Subtotal:</span>
                <span className="font-medium">
                  {formatCurrency(sale.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="text-muted-foreground">IVA:</span>
                <span className="font-medium">{formatCurrency(sale.tax)}</span>
              </div>
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="text-muted-foreground">Descuento:</span>
                <span className="font-medium text-red-600">
                  {formatCurrency(sale.discount)}
                </span>
              </div>
              {sale.installationCost > 0 && (
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">
                    Costo de Instalación:
                  </span>
                  <span className="font-medium text-blue-600">
                    {formatCurrency(sale.installationCost)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-base sm:text-lg font-bold border-t-2 pt-2 mt-2">
                <span>TOTAL:</span>
                <span>{formatCurrency(sale.total)}</span>
              </div>
            </div>
          </div>

          {/* Detalles y Notas */}
          {(sale.saleDetails || sale.installationDetails || sale.notes) && (
            <div className="space-y-4">
              {sale.saleDetails && (
                <div>
                  <h4 className="font-semibold mb-2 text-sm sm:text-base">
                    Detalles de Venta
                  </h4>
                  <div className="bg-muted/50 rounded-lg p-3 sm:p-4 text-xs sm:text-sm whitespace-pre-wrap">
                    {sale.saleDetails}
                  </div>
                </div>
              )}
              {sale.installationDetails && (
                <div>
                  <h4 className="font-semibold mb-2 text-sm sm:text-base">
                    Detalles de Instalación
                  </h4>
                  <div className="bg-muted/50 rounded-lg p-3 sm:p-4 text-xs sm:text-sm whitespace-pre-wrap">
                    {sale.installationDetails}
                  </div>
                </div>
              )}
              {sale.notes && (
                <div>
                  <h4 className="font-semibold mb-2 text-sm sm:text-base">
                    Notas Adicionales
                  </h4>
                  <div className="bg-muted/50 rounded-lg p-3 sm:p-4 text-xs sm:text-sm whitespace-pre-wrap">
                    {sale.notes}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Vista de impresión - Solo se muestra al imprimir */}
        <div
          ref={printRef}
          className="hidden print:block p-12 bg-white text-slate-950"
          style={pdfStyles}
        >
          {/* Encabezado de impresión */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-center text-slate-800 mb-8">
              Comprobante de Venta
            </h1>

            <div className="flex flex-row justify-between items-start gap-6 mb-6">
              {/* Logo y datos de la empresa */}
              <div className="space-y-1 text-slate-700">
                <h2 className="text-4xl font-bold text-slate-900">SOMME</h2>
                <p className="text-sm">Cochabamba - Cercado</p>
                <p className="text-sm">martinezmamaniedgar@gmail.com</p>
                <p className="text-sm">
                  Hora: {new Date().toLocaleTimeString("es-BO")}
                </p>
                <p className="text-sm">Fecha: {formatDate(new Date())}</p>
              </div>

              {/* Logo */}
              <div className="flex justify-end">
                <div className="w-32 h-32 flex items-center justify-center">
                  <img
                    src="/img/logo.png"
                    alt="Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Información de contacto */}
            <div className="text-right mb-6 text-slate-700">
              <p className="text-sm font-semibold text-slate-900">
                ING. Edgar Martinez Mamani
              </p>
              <p className="text-sm">Contactos: +591 79960578</p>
            </div>

            {/* Información de la venta */}
            <div className="grid grid-cols-2 gap-6 mb-6 text-slate-700">
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-slate-500">Vendedor:</p>
                  <p className="font-semibold text-slate-900">
                    {sale.sellerName || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Sucursal:</p>
                  <p className="font-semibold text-slate-900">
                    {sale.branchName || "Sin sucursal"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Método de Pago:</p>
                  <PaymentMethodDisplay sale={sale} />
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <p className="text-sm text-slate-500">Código:</p>
                  <p className="font-semibold text-slate-900">{sale.id}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Cliente:</p>
                  <p className="font-semibold text-slate-900">
                    {sale.clientName}
                  </p>
                </div>
                {salePriceTypeLabel && (
                  <div>
                    <p className="text-sm text-slate-500">Tipo de Venta:</p>
                    <p className="font-semibold text-slate-900">
                      {salePriceTypeLabel}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-slate-500">
                    Fecha y Hora de Venta:
                  </p>
                  <p className="font-semibold text-slate-900">
                    {formatDate(sale.date)} - {formatTime(sale.date)}
                  </p>
                </div>
              </div>
            </div>

            {/* Detalles de Venta */}
            {sale.saleDetails && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-slate-800 mb-3 border-b border-slate-200 pb-2">
                  Detalles de Venta
                </h3>
                <div className="text-slate-700 bg-white border border-slate-200 rounded-lg p-4">
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">
                    {sale.saleDetails}
                  </div>
                </div>
              </div>
            )}

            {/* Detalles de Instalación */}
            {sale.installationDetails && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-slate-800 mb-3 border-b border-slate-200 pb-2">
                  Detalles de Instalación
                </h3>
                <div className="text-slate-700 bg-white border border-slate-200 rounded-lg p-4">
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">
                    {sale.installationDetails}
                  </div>
                </div>
              </div>
            )}

            {/* Notas Adicionales */}
            {sale.notes && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-slate-800 mb-3 border-b border-slate-200 pb-2">
                  Notas Adicionales
                </h3>
                <div className="text-slate-700 bg-white border border-slate-200 rounded-lg p-4">
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">
                    {sale.notes}
                  </div>
                </div>
              </div>
            )}

            {/* Tabla de productos */}
            <div className="mb-6 overflow-x-auto">
              <h3 className="text-lg font-semibold text-slate-800 mb-3 uppercase tracking-wide">
                Detalle Productos
              </h3>
              <div className="w-full overflow-x-auto">
                <table className="w-full text-sm border-collapse border border-slate-200 min-w-[600px]">
                  <thead>
                    <tr className="bg-slate-100 hover:bg-slate-100 border-b border-slate-200">
                      <th className="h-10 px-4 text-left align-middle font-bold text-slate-900">
                        Producto
                      </th>
                      {hasBrand && (
                        <th className="h-10 px-4 text-left align-middle font-bold text-slate-900">
                          Marca
                        </th>
                      )}
                      {hasModel && (
                        <th className="h-10 px-4 text-left align-middle font-bold text-slate-900">
                          Modelo
                        </th>
                      )}
                      <th className="h-10 px-4 text-right align-middle font-bold text-slate-900">
                        Cantidad (U)
                      </th>
                      <th className="h-10 px-4 text-right align-middle font-bold text-slate-900">
                        Precio
                      </th>
                      <th className="h-10 px-4 text-right align-middle font-bold text-slate-900">
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sale.items?.map((item, index) => (
                      <tr
                        key={`${item.productId}-${index}`}
                        className="border-b border-slate-200 hover:bg-slate-50"
                      >
                        <td className="p-4 align-middle font-medium text-slate-900">
                          {item.product?.name || `Producto ${item.productId}`}
                          {getPriceTypeLabel(item.priceType) && (
                            <div className="mt-0.5 text-xs text-slate-500">
                              Precio {getPriceTypeLabel(item.priceType)}
                            </div>
                          )}
                        </td>
                        {hasBrand && (
                          <td className="p-4 align-middle text-slate-700">
                            {item.product?.brand || "-"}
                          </td>
                        )}
                        {hasModel && (
                          <td className="p-4 align-middle text-slate-700">
                            {item.product?.model || "-"}
                          </td>
                        )}
                        <td className="p-4 align-middle text-right text-slate-900">
                          {item.quantity}
                        </td>
                        <td className="p-4 align-middle text-right text-slate-900">
                          {formatCurrency(item.price)}
                        </td>
                        <td className="p-4 align-middle text-right font-semibold text-slate-900">
                          {formatCurrency(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totales */}
            <div className="flex justify-end">
              <div className="w-1/2 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Subtotal:</span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(sale.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">IVA (16%):</span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(sale.tax)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Descuento:</span>
                  <span className="font-semibold text-red-600">
                    -{formatCurrency(sale.discount)}
                  </span>
                </div>
                {sale.installationCost > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">
                      Costo de Instalación:
                    </span>
                    <span className="font-semibold text-blue-600">
                      {formatCurrency(sale.installationCost)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold border-t-2 border-slate-300 pt-2 mt-2">
                  <span className="text-slate-900">TOTAL:</span>
                  <span className="text-slate-900">
                    {formatCurrency(sale.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalLayout>
  );
}

// Función para generar el contenido HTML del PDF (escapa todo contenido de usuario para prevenir XSS)
function createPDFContent(sale: Sale): string {
  const hasBrand = sale.items?.some((item) => item.product?.brand);
  const hasModel = sale.items?.some((item) => item.product?.model);
  const salePriceTypeLabel = getSalePriceTypeLabel(sale.items);

  return `
        <div class="pdf-container">
            <h1>Comprobante de Venta</h1>
            
            <div class="header">
                <div class="company-info">
                    <h2>SOMME</h2>
                    <p>Cochabamba - Cercado</p>
                    <p>martinezmamaniedgar@gmail.com</p>
                    <p>Hora: ${new Date().toLocaleTimeString("es-BO")}</p>
                    <p>Fecha: ${formatDate(new Date())}</p>
                </div>
                <div class="logo-container">
                    <img src="/img/logo.png" alt="SOMME Logo" class="logo" />
                </div>
            </div>
            
            <div class="contact-info-section">
                <p><strong>ING. Edgar Martinez Mamani</strong></p>
                <p>Contactos: +591 79960578</p>
            </div>

            <div class="sale-info">
                <div class="info-col">
                    <div class="info-item">
                        <span class="label">Vendedor:</span>
                        <span class="value">${escapeHtml(sale.sellerName || "N/A")}</span>
                    </div>
                    <div class="info-item">
                        <span class="label">Sucursal:</span>
                        <span class="value">${escapeHtml(sale.branchName || "Sin sucursal")}</span>
                    </div>
                    <div class="info-item">
                        <span class="label">Método de Pago:</span>
                        <span class="value">${
                          sale.payments && sale.payments.length > 1
                            ? "Mixto (" +
                              sale.payments
                                .map(
                                  (p) =>
                                    `${escapeHtml(formatPaymentLabel(p.method))} ${escapeHtml(formatCurrency(p.amount))}`,
                                )
                                .join(" + ") +
                              ")"
                            : escapeHtml(formatPaymentLabel(sale.paymentMethod))
                        }</span>
                    </div>
                </div>
                <div class="info-col">
                    <div class="info-item">
                        <span class="label">Código:</span>
                        <span class="value">${escapeHtml(sale.id)}</span>
                    </div>
                    <div class="info-item">
                        <span class="label">Cliente:</span>
                        <span class="value">${escapeHtml(sale.clientName)}</span>
                    </div>
                    ${
                      salePriceTypeLabel
                        ? `
                    <div class="info-item">
                        <span class="label">Tipo de Venta:</span>
                        <span class="value">${escapeHtml(salePriceTypeLabel)}</span>
                    </div>
                    `
                        : ""
                    }
                    <div class="info-item">
                        <span class="label">Fecha y Hora de Venta:</span>
                        <span class="value">${escapeHtml(formatDate(sale.date))} - ${escapeHtml(formatTime(sale.date))}</span>
                    </div>
                </div>
            </div>

            <div class="products-section">
                <h3>Detalle Productos</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Producto</th>
                            ${hasBrand ? "<th>Marca</th>" : ""}
                            ${hasModel ? "<th>Modelo</th>" : ""}
                            <th>Cantidad (U)</th>
                            <th>Precio</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${
                          sale.items
                            ?.map(
                              (item) => `
                            <tr>
                                <td>${escapeHtml(item.product?.name || `Producto ${item.productId}`)}</td>
                                ${hasBrand ? `<td>${escapeHtml(item.product?.brand || "-")}</td>` : ""}
                                ${hasModel ? `<td>${escapeHtml(item.product?.model || "-")}</td>` : ""}
                                <td>${escapeHtml(String(item.quantity))}</td>
                                <td>${escapeHtml(formatCurrency(item.price))}</td>
                                <td>${escapeHtml(formatCurrency(item.subtotal))}</td>
                            </tr>
                            ${
                              getPriceTypeLabel(item.priceType)
                                ? `<tr><td colspan="${hasBrand && hasModel ? 6 : hasBrand || hasModel ? 5 : 4}" style="font-size:10px;color:#64748b;padding:4px 8px;background:#f8fafc;">Precio ${escapeHtml(getPriceTypeLabel(item.priceType))}</td></tr>`
                                : ""
                            }
                            ${
                              (item as { serialNumbers?: string[] }).serialNumbers?.length
                                ? `<tr><td colspan="${hasBrand && hasModel ? 6 : hasBrand || hasModel ? 5 : 4}" style="font-size:10px;color:#64748b;padding:4px 8px;background:#f8fafc;">S/N: ${escapeHtml((item as { serialNumbers?: string[] }).serialNumbers!.join(", "))}</td></tr>`
                                : ""
                            }
                        `,
                            )
                            .join("") || ""
                        }
                    </tbody>
                </table>
            </div>

            <div class="totals">
                <div>
                    <div class="total-item">
                        <span>Subtotal:</span>
                        <span>${formatCurrency(sale.subtotal)}</span>
                    </div>
                    <div class="total-item">
                        <span>IVA (16%):</span>
                        <span>${formatCurrency(sale.tax)}</span>
                    </div>
                    <div class="total-item">
                        <span>Descuento:</span>
                        <span style="color: #ef4444;">-${formatCurrency(sale.discount)}</span>
                    </div>
                    ${
                      sale.installationCost > 0
                        ? `
                    <div class="total-item">
                        <span>Costo de Instalación:</span>
                        <span style="color: #3b82f6;">${formatCurrency(sale.installationCost)}</span>
                    </div>
                    `
                        : ""
                    }
                    <div class="total-item grand-total">
                        <span>TOTAL:</span>
                        <span>${formatCurrency(sale.total)}</span>
                    </div>
                </div>
            </div>

            ${
              sale.saleDetails
                ? `
            <div class="details-section">
                <h3>Detalles de Venta</h3>
                <div class="details-content">${escapeHtml(sale.saleDetails).replace(/\n/g, "<br>")}</div>
            </div>
            `
                : ""
            }

            ${
              sale.installationDetails
                ? `
            <div class="details-section">
                <h3>Detalles de Instalación</h3>
                <div class="details-content">${escapeHtml(sale.installationDetails).replace(/\n/g, "<br>")}</div>
            </div>
            `
                : ""
            }

            ${
              sale.notes
                ? `
            <div class="details-section">
                <h3>Notas Adicionales</h3>
                <div class="details-content">${escapeHtml(sale.notes).replace(/\n/g, "<br>")}</div>
            </div>
            `
                : ""
            }
        </div>
    `;
}

// Función para generar los estilos CSS del PDF
function getPDFStyles(): string {
  return `
        @page {
            margin: 20mm;
            size: A4;
        }
        
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            font-size: 12px;
            line-height: 1.4;
            color: #0f172a;
            margin: 0;
            padding: 20px;
        }
        
        .pdf-container {
            max-width: 100%;
            margin: 0 auto;
        }
        
        h1 {
            text-align: center;
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 30px;
            color: #1e293b;
        }
        
        h2 {
            font-size: 28px;
            font-weight: bold;
            margin: 0;
            color: #0f172a;
        }
        
        h3 {
            font-size: 16px;
            font-weight: bold;
            margin: 20px 0 10px 0;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #475569;
        }
        
        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 30px;
            gap: 20px;
        }
        
        .company-info {
            flex: 1;
        }
        
        .company-info p {
            margin: 4px 0;
            font-size: 11px;
            color: #64748b;
        }
        
        .logo-container {
            display: flex;
            justify-content: flex-end;
            align-items: flex-start;
        }
        
        .logo {
            width: 120px;
            height: 120px;
            object-fit: contain;
        }
        
        .contact-info-section {
            text-align: right;
            margin-bottom: 30px;
        }
        
        .contact-info-section p {
            margin: 4px 0;
            font-size: 11px;
            color: #64748b;
        }
        
        .sale-info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 30px;
        }
        
        .info-col {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        
        .info-item {
            display: flex;
            justify-content: space-between;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 4px;
        }
        
        .label {
            color: #64748b;
            font-size: 11px;
        }
        
        .value {
            font-weight: 600;
            color: #0f172a;
        }
        
        .products-section {
            margin-bottom: 30px;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11px;
        }
        
        th {
            background-color: #f1f5f9;
            border: 1px solid #e2e8f0;
            padding: 8px;
            text-align: left;
            font-weight: bold;
            color: #0f172a;
        }
        
        td {
            border: 1px solid #e2e8f0;
            padding: 8px;
            text-align: left;
        }
        
        td:nth-child(n+4) {
            text-align: right;
        }
        
        tbody tr:nth-child(even) {
            background-color: #f8fafc;
        }
        
        .totals {
            display: flex;
            justify-content: flex-end;
        }
        
        .totals > div {
            width: 50%;
            max-width: 300px;
        }
        
        .total-item {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
            font-size: 12px;
        }
        
        .grand-total {
            font-size: 16px;
            font-weight: bold;
            border-top: 2px solid #e2e8f0;
            padding-top: 12px;
            margin-top: 12px;
        }
        
        .details-section {
            margin-bottom: 30px;
            page-break-inside: avoid;
        }
        
        .details-content {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px;
            font-size: 11px;
            line-height: 1.5;
            color: #374151;
            white-space: pre-wrap;
        }
        
        .details-content br {
            line-height: 1.5;
        }
        
        @media print {
            body {
                padding: 0;
            }
            
            .header {
                page-break-inside: avoid;
            }
            
            .products-section {
                page-break-inside: avoid;
            }
            
            .details-section {
                page-break-inside: avoid;
            }
            
            table {
                page-break-inside: auto;
            }
            
            tr {
                page-break-inside: avoid;
                page-break-after: auto;
            }
        }
    `;
}
