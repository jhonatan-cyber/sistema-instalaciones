"use client";

import { useRef, useState } from "react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Badge } from "@/components/ui/badge";
import {
  Store,
  User,
  Calendar,
  CreditCard,
  Package,
  FileText,
} from "lucide-react";
import {
  formatCurrency,
  formatDate,
  formatPaymentLabel,
  formatTime,
} from "@/lib/format-utils";
import { useReactToPrint } from "react-to-print";
import { toast } from "sonner";

// Fila del listado del reporte de ventas (SalesData.salesList)
export interface ReportSaleRow {
  id: string;
  date: string;
  client: string;
  seller: string;
  branch: string;
  paymentMethod: string;
  payments?: { method: string; amount: number }[] | null;
  products: string;
  subtotal: number;
  discount: number;
  total: number;
  investment: number;
  profit: number;
}

interface ReportSaleDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sale: ReportSaleRow | null;
  // Ventas de la misma sucursal (visibles en el listado) para navegar
  branchSales?: ReportSaleRow[];
  onNavigate?: (sale: ReportSaleRow) => void;
}

function PaymentBreakdown({ sale }: { sale: ReportSaleRow }) {
  const hasSplit = Array.isArray(sale.payments) && sale.payments.length > 1;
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
  return (
    <span className="font-medium capitalize">
      {formatPaymentLabel(sale.paymentMethod)}
    </span>
  );
}

export function ReportSaleDetailDialog({
  open,
  onOpenChange,
  sale,
  branchSales,
  onNavigate,
}: ReportSaleDetailDialogProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  // Lista navegable: las ventas de la misma sucursal; si no se proveen, solo
  // la venta actual.
  const navigationSales =
    branchSales && branchSales.length > 0 ? branchSales : sale ? [sale] : [];
  const currentIndex = sale
    ? navigationSales.findIndex((item) => item.id === sale.id)
    : -1;
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex >= 0 && currentIndex < navigationSales.length - 1;

  const handleNavigate = (offset: number) => {
    if (!onNavigate || currentIndex < 0) return;
    const target = navigationSales[currentIndex + offset];
    if (target) onNavigate(target);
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

      const iframeDoc = iframe.contentWindow?.document;
      if (!iframeDoc) {
        throw new Error("No se pudo crear el iframe para generar el PDF");
      }

      const content = createPDFContent(sale);
      const styles = getPDFStyles();

      iframeDoc.open();
      iframeDoc.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <style>
                        * { box-sizing: border-box; }
                        body { margin: 0; padding: 0; background: white; }
                        ${styles}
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

      const canvas = await html2canvas(iframeDoc.body, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: 794,
      });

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

      pdf.save(`Venta-${sale.id}.pdf`);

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

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={`Detalle de Venta #${sale.id}`}
      description={`Venta del reporte seleccionado · ${sale.branch} · ${
        navigationSales.length > 1 ? `${currentIndex + 1} de ${navigationSales.length}` : ""
      }`}
      icon={<FileText className="h-5 w-5" />}
      maxWidth="2xl"
      headerColor="primary"
      className="dark:border-stone-800"
      headerClassName="dark:border-b dark:border-stone-800 dark:from-stone-900 dark:to-stone-950 dark:text-stone-100"
      contentClassName="dark:bg-stone-950"
      footerClassName="dark:border-stone-800 dark:bg-stone-950"
      actions={[
        {
          label: "← Anterior",
          onClick: () => handleNavigate(-1),
          variant: "secondary",
          disabled: !canGoPrev,
          className: "rounded-full flex-1 sm:flex-none",
        },
        {
          label: "Siguiente →",
          onClick: () => handleNavigate(1),
          variant: "secondary",
          disabled: !canGoNext,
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
      <div className="space-y-6">
        {/* Vista en pantalla - NO se imprime */}
        <div className="print:hidden space-y-6">
          {/* Desglose por sucursal — destacado */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-600/40 bg-emerald-50 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/40">
            <div className="flex min-w-0 items-center gap-3">
              <div className="shrink-0 rounded-lg bg-emerald-600 p-2 dark:bg-emerald-500/20">
                <Store className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-emerald-800 dark:text-emerald-300">Sucursal</p>
                <p className="truncate font-semibold text-emerald-950 dark:text-emerald-100" title={sale.branch}>{sale.branch}</p>
              </div>
            </div>
            <Badge variant="outline" className="shrink-0 border-emerald-700/40 bg-white/60 text-xs text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-200">
              Venta del reporte
            </Badge>
          </div>

          {/* Información General */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              Información General
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-3">
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Cliente</span>
                <span className="font-medium">{sale.client}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Vendedor</span>
                <span className="font-medium">{sale.seller || "N/A"}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Fecha
                </span>
                <span className="font-medium">
                  {formatDate(sale.date)} - {formatTime(sale.date)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground flex items-center gap-1">
                  <CreditCard className="h-3.5 w-3.5" />
                  Método de Pago
                </span>
                <PaymentBreakdown sale={sale} />
              </div>
            </div>
          </div>

          {/* Productos */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Package className="h-4 w-4 text-muted-foreground" />
              Productos
            </h3>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">
              {sale.products}
            </p>
          </div>

          {/* Totales */}
          <div className="space-y-2 rounded-lg border bg-muted/40 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Subtotal</span>
              <span className="font-medium">{formatCurrency(sale.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Descuento</span>
              <span className="font-medium text-muted-foreground">
                {sale.discount > 0 ? formatCurrency(sale.discount) : "-"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Inversión</span>
              <span className="font-medium text-red-500">
                {formatCurrency(sale.investment)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Ganancia</span>
              <span className="font-medium text-emerald-600">
                {formatCurrency(sale.profit)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t pt-2">
              <span className="font-semibold">Total</span>
              <span className="font-bold text-lg">
                {formatCurrency(sale.total)}
              </span>
            </div>
          </div>
        </div>

        {/* Vista de impresión - Solo se muestra al imprimir */}
        <div
          ref={printRef}
          className="hidden print:block p-12 bg-white text-slate-950"
          style={pdfStyles}
        >
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-center text-slate-800 mb-8">
              Detalle de Venta
            </h1>

            <div className="flex flex-row justify-between items-start gap-6 mb-6">
              <div className="space-y-1 text-slate-700">
                <h2 className="text-4xl font-bold text-slate-900">SOMME</h2>
                <p className="text-sm">
                  Hora: {formatTime(new Date())}
                </p>
                <p className="text-sm">Fecha: {formatDate(new Date())}</p>
              </div>
              <div className="text-right text-slate-700">
                <p className="text-sm font-semibold text-slate-900">
                  Código: {sale.id}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-6 text-slate-700">
              <div className="space-y-2">
                <p className="text-sm">
                  <span className="font-semibold text-slate-900">Sucursal:</span>{" "}
                  {sale.branch}
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-slate-900">Cliente:</span>{" "}
                  {sale.client}
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-slate-900">Vendedor:</span>{" "}
                  {sale.seller || "N/A"}
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-slate-900">Fecha:</span>{" "}
                  {formatDate(sale.date)}
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-slate-900">Método de pago:</span>{" "}
                  {formatPaymentLabel(sale.paymentMethod)}
                  {Array.isArray(sale.payments) && sale.payments.length > 1
                    ? ` (${sale.payments
                        .map(
                          (p) =>
                            `${formatPaymentLabel(p.method)} ${formatCurrency(p.amount)}`,
                        )
                        .join(" + ")})`
                    : ""}
                </p>
              </div>
            </div>

            <h3 className="font-semibold text-slate-900 mb-2">Productos</h3>
            <p className="text-sm text-slate-700 whitespace-pre-wrap mb-6">
              {sale.products}
            </p>

            <h3 className="font-semibold text-slate-900 mb-2">Totales</h3>
            <div className="space-y-1 text-sm text-slate-700">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(sale.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Descuento</span>
                <span>
                  {sale.discount > 0 ? formatCurrency(sale.discount) : "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Inversión</span>
                <span>{formatCurrency(sale.investment)}</span>
              </div>
              <div className="flex justify-between">
                <span>Ganancia</span>
                <span>{formatCurrency(sale.profit)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 border-t pt-1 mt-1">
                <span>Total</span>
                <span>{formatCurrency(sale.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalLayout>
  );
}

function createPDFContent(sale: ReportSaleRow): string {
  const paymentText = Array.isArray(sale.payments) && sale.payments.length > 1
    ? `Mixto (${sale.payments
        .map(
          (p) =>
            `${formatPaymentLabel(p.method)} ${formatCurrency(p.amount)}`,
        )
        .join(" + ")})`
    : formatPaymentLabel(sale.paymentMethod)

  return `
    <div class="pdf-container">
        <h1>Detalle de Venta</h1>

        <div class="company-header">
            <div>
                <h2>SOMME</h2>
                <p>Fecha: ${formatDate(new Date())}</p>
                <p>Hora: ${formatTime(new Date())}</p>
            </div>
            <div class="text-right">
                <p class="code">Código: ${sale.id}</p>
            </div>
        </div>

        <div class="info-section">
            <p><strong>Sucursal:</strong> ${sale.branch}</p>
            <p><strong>Cliente:</strong> ${sale.client}</p>
            <p><strong>Vendedor:</strong> ${sale.seller || "N/A"}</p>
            <p><strong>Fecha:</strong> ${formatDate(sale.date)}</p>
            <p><strong>Método de pago:</strong> ${paymentText}</p>
        </div>

        <h3>Productos</h3>
        <p class="products">${sale.products}</p>

        <h3>Totales</h3>
        <div class="totals">
            <div class="total-row"><span>Subtotal</span><span>${formatCurrency(sale.subtotal)}</span></div>
            <div class="total-row"><span>Descuento</span><span>${sale.discount > 0 ? formatCurrency(sale.discount) : "-"}</span></div>
            <div class="total-row"><span>Inversión</span><span>${formatCurrency(sale.investment)}</span></div>
            <div class="total-row"><span>Ganancia</span><span>${formatCurrency(sale.profit)}</span></div>
            <div class="total-row total"><span>Total</span><span>${formatCurrency(sale.total)}</span></div>
        </div>
    </div>
  `
}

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
        .pdf-container { max-width: 100%; margin: 0 auto; }
        h1 { text-align: center; font-size: 24px; font-weight: bold; margin-bottom: 30px; color: #1e293b; }
        h2 { font-size: 28px; font-weight: bold; margin: 0; color: #0f172a; }
        h3 { font-size: 16px; font-weight: bold; margin: 20px 0 8px; color: #1e293b; border-bottom: 2px solid #0f172a; padding-bottom: 4px; }
        .company-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
        .company-header p { margin: 2px 0; color: #334155; }
        .text-right { text-align: right; }
        .code { font-weight: 600; color: #0f172a !important; }
        .info-section { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; background: #f8fafc; }
        .info-section p { margin: 4px 0; color: #334155; }
        .info-section strong { color: #0f172a; }
        .products { white-space: pre-wrap; color: #334155; }
        .totals { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; }
        .total-row { display: flex; justify-content: space-between; padding: 4px 0; color: #334155; }
        .total-row.total { border-top: 2px solid #0f172a; margin-top: 6px; padding-top: 8px; font-weight: bold; color: #0f172a; font-size: 14px; }
  `
}
