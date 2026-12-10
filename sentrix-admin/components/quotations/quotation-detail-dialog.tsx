"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ModalLayout } from "@/components/ui/modal-layout";
import { generateQuotationPDF } from "@/lib/pdf-generator";
import { useReactToPrint } from "react-to-print";
import { FileText,   Package } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import type { Quotation } from "@/lib/types";
import { toast } from "sonner";

interface QuotationDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: Quotation | null;
}

export function QuotationDetailDialog({
  open,
  onOpenChange,
  quotation,
}: QuotationDetailDialogProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [, ] = useState(false);

  const handlePrint = useReactToPrint({
    // @ts-expect-error - react-to-print v3 uses contentRef but types might be mismatching
    contentRef: printRef,
  });

  const handleDownloadPDF = async () => {
    if (!quotation) return;

    const toastId = toast.loading("Generando PDF...");

    try {
      await generateQuotationPDF(quotation);
      toast.success("PDF generado correctamente", {
        id: toastId,
      });
    } catch (error) {
      toast.error("Error al generar PDF", {
        id: toastId,
        description: error instanceof Error ? error.message : "No se pudo crear el archivo",
      });
    }
  };

  if (!quotation) return null;

  const shippingCost = quotation.shippingCost || 0;
  const installationCost = quotation.installationCost || 0;
  const iva = quotation.iva ?? 0;
  const installationDetail = quotation.installationDetail || "";
  const notes = quotation.notes || "";

  // Verificar si algún producto tiene marca o modelo
  const hasBrand = quotation.items?.some((item) => item.product?.brand);
  const hasModel = quotation.items?.some((item) => item.product?.model);

  // Estilos seguros para PDF (hexadecimales) para sobrescribir variables oklch que rompen html2canvas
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
      dataModal="quotation-detail"
      closeOnClickOutside={true}
      closeOnEscape={true}
      title="Detalle Cotización"
      description={`Código: ${quotation.id}`}
      icon={<FileText className="h-5 w-5" />}
      maxWidth="4xl"
      headerColor="primary"
      actions={[
        {
          label: "PDF",
          onClick: handleDownloadPDF,
          variant: "destructive",
          className: "rounded-full flex-1 sm:flex-none hover:scale-105 transition-all duration-200 shadow-sm hover:shadow-md",
        },
        {
          label: "Imprimir",
          onClick: handlePrint,
          className: "rounded-full flex-1 sm:flex-none bg-primary hover:bg-primary/90 text-primary-foreground hover:scale-105 transition-all duration-200 shadow-sm hover:shadow-md",
        },
        {
          label: "Cerrar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          className: "rounded-full px-8 w-full sm:w-auto hover:bg-muted transition-all duration-200",
        },
      ]}
    >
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
                <span className="font-medium">{quotation.clientName}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Vendedor</span>
                <span className="font-medium">
                  {quotation.sellerName || "N/A"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">
                  Válido hasta
                </span>
                <span className="font-medium">
                  {formatDate(quotation.validUntil)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">
                  Fecha de Creación
                </span>
                <span className="font-medium">
                  {formatDate(quotation.date)}
                </span>
              </div>
            </div>
          </div>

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
                    {quotation.items?.map((item, index) => (
                      <tr key={index} className="hover:bg-muted/50">
                        <td className="p-2 sm:p-3 text-xs sm:text-sm uppercase font-medium">
                          {item.product?.name ||
                            item.productName ||
                            `Producto ${item.productId || "Manual"}`}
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
                          {formatCurrency(
                            item.subtotal || item.quantity * item.price,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Vista de cards para móvil */}
            <div className="sm:hidden space-y-3">
              {quotation.items?.map((item, index) => (
                <div key={index} className="border rounded-lg p-3 bg-card">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-sm leading-tight uppercase">
                        {item.product?.name ||
                          item.productName ||
                          item.productCatalog?.name ||
                          `Producto ${item.productId || "Manual"}`}
                      </h4>
                      <div className="text-right">
                        <div className="text-sm font-semibold">
                          {formatCurrency(
                            item.subtotal || item.quantity * item.price,
                          )}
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
                  {formatCurrency(quotation.subtotal)}
                </span>
              </div>
              {iva > 0 && (
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">IVA ({iva}%):</span>
                  <span className="font-medium">
                    {formatCurrency(quotation.tax)}
                  </span>
                </div>
              )}
              {shippingCost > 0 && (
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">
                    Costo de Envío:
                  </span>
                  <span className="font-medium text-amber-600">
                    {formatCurrency(shippingCost)}
                  </span>
                </div>
              )}
              {quotation.discount > 0 && (
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">Descuento:</span>
                  <span className="font-medium text-red-600">
                    -{formatCurrency(quotation.discount)}
                  </span>
                </div>
              )}
              {installationCost > 0 && (
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">
                    Costo de Instalación:
                  </span>
                  <span className="font-medium text-blue-600">
                    {formatCurrency(installationCost)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-base sm:text-lg font-bold border-t-2 pt-2 mt-2">
                <span>TOTAL:</span>
                <span>{formatCurrency(quotation.total)}</span>
              </div>
            </div>
          </div>

          {/* Detalles y Notas */}
          {(installationDetail || notes) && (
            <div className="space-y-4">
              {installationDetail && (
                <div>
                  <h4 className="font-semibold mb-2 text-sm sm:text-base">
                    Detalle de Instalación
                  </h4>
                  <div className="bg-muted/50 rounded-lg p-3 sm:p-4 text-xs sm:text-sm whitespace-pre-wrap">
                    {installationDetail}
                  </div>
                </div>
              )}
              {notes && (
                <div>
                  <h4 className="font-semibold mb-2 text-sm sm:text-base">
                    Observaciones
                  </h4>
                  <div className="bg-muted/50 rounded-lg p-3 sm:p-4 text-xs sm:text-sm whitespace-pre-wrap">
                    {notes}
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
              Detalle Cotización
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
                  <Image
                    src="/img/logo.png"
                    alt="Logo"
                    width={128}
                    height={128}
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

            {/* Información de la cotización */}
            <div className="grid grid-cols-2 gap-6 mb-6 text-slate-700">
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-slate-500">Usuario:</p>
                  <p className="font-semibold text-slate-900">
                    {quotation.sellerName || "N/A"}
                  </p>
                </div>
                {notes && (
                  <div>
                    <p className="text-sm text-slate-500">Observaciones:</p>
                    <p className="font-semibold text-slate-900">{notes}</p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div>
                  <p className="text-sm text-slate-500">Cliente:</p>
                  <p className="font-semibold text-slate-900">
                    {quotation.clientName}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Válido hasta:</p>
                  <p className="font-semibold text-slate-900">
                    {formatDate(quotation.validUntil)}
                  </p>
                </div>
              </div>
            </div>

            {/* Detalles de Instalación */}
            {installationDetail && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-slate-800 mb-3 border-b border-slate-200 pb-2">
                  Detalle de Instalación
                </h3>
                <div className="text-slate-700 bg-white border border-slate-200 rounded-lg p-4">
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">
                    {installationDetail}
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
                    {quotation.items?.map((item, index) => (
                      <tr
                        key={`${item.productId}-${index}`}
                        className="border-b border-slate-200 hover:bg-slate-50"
                      >
                        <td className="p-4 align-middle font-bold text-slate-900 uppercase">
                          {item.product?.name ||
                            item.productName ||
                            `Producto ${item.productId || "Manual"}`}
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
                          {formatCurrency(
                            item.subtotal || item.quantity * item.price,
                          )}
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
                    {formatCurrency(quotation.subtotal)}
                  </span>
                </div>
                {iva > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">IVA ({iva}%):</span>
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(quotation.tax)}
                    </span>
                  </div>
                )}
                {shippingCost > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Costo de Envío:</span>
                    <span className="font-semibold text-amber-600">
                      {formatCurrency(shippingCost)}
                    </span>
                  </div>
                )}
                {quotation.discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Descuento:</span>
                    <span className="font-semibold text-red-600">
                      -{formatCurrency(quotation.discount)}
                    </span>
                  </div>
                )}
                {installationCost > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">
                      Costo de Instalación:
                    </span>
                    <span className="font-semibold text-blue-600">
                      {formatCurrency(installationCost)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold border-t-2 border-slate-300 pt-2 mt-2">
                  <span className="text-slate-900">TOTAL:</span>
                  <span className="text-slate-900">
                    {formatCurrency(quotation.total)}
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
