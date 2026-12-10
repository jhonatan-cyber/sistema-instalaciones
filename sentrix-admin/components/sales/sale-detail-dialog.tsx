"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ModalLayout } from "@/components/ui/modal-layout";
import { useReactToPrint } from "react-to-print";

import {
  FileText,
  RotateCcw,
  CopyPlus,
  Share2,
} from "lucide-react";
import { formatCurrency } from "@/lib/format-utils";
import type { Sale } from "@/lib/types";
import { toast } from "sonner";
import { SaleRefundDialog } from "./sale-refund-dialog";
import { apiFetchJson } from "@/lib/api-config";
import { getPDFStyles } from "./sale-detail-pdf-styles";
import { createPDFContent } from "./sale-detail-pdf-content";
import { SaleDetailScreenView } from "./sale-detail-screen-view";
import { SaleDetailPrintView } from "./sale-detail-print-view";
import { getSalePriceTypeLabel } from "./sale-detail-dialog-utils";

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
  const [, ] = useState(false);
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
    } catch  {
      toast.dismiss();
      toast.error("Error al generar el PDF");
    }
  };

  if (!sale) return null;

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
        <SaleDetailScreenView
          sale={sale}
          salePriceTypeLabel={salePriceTypeLabel}
          hasBrand={hasBrand}
          hasModel={hasModel}
        />

        <SaleDetailPrintView
          sale={sale}
          salePriceTypeLabel={salePriceTypeLabel}
          hasBrand={hasBrand}
          hasModel={hasModel}
          printRef={printRef}
        />
      </div>
    </ModalLayout>
  );
}

