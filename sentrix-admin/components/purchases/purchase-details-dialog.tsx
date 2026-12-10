"use client";

import { useRef } from "react";
import Image from "next/image";
import { generatePurchasePDF } from "@/lib/pdf-generator";
import { ModalLayout } from "@/components/ui/modal-layout";
import { FileText, Package } from "lucide-react";
import { formatCurrency, formatDate, formatTime } from "@/lib/format-utils";
import type { Purchase } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useReactToPrint } from "react-to-print";
import { logger } from "@/lib/server/logger";
interface PurchaseDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  purchase: Purchase | null;
}

export function PurchaseDetailsDialog({
  open,
  onOpenChange,
  purchase,
}: PurchaseDetailsDialogProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    // @ts-expect-error - react-to-print v3 uses contentRef but types might be mismatching
    contentRef: printRef,
  });

  if (!purchase) {
    return null;
  }

  const hasBrand = purchase.items?.some((item) => item.product?.brand);
  const hasModel = purchase.items?.some((item) => item.product?.model);

  const pdfStyles = {
    fontFamily: "'Inter', sans-serif",
  };

  const handleDownloadPDF = async () => {
    try {
      await generatePurchasePDF(purchase);
      toast.success("PDF generado correctamente");
    } catch (error) {
      toast.error("Error al generar el PDF");
      logger.error("Error al generar el PDF de compra", { error });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, string> = {
      pending: "Pendiente",
      completed: "Completada",
      cancelled: "Cancelada",
    };
    return <Badge variant="outline">{statusMap[status] || status}</Badge>;
  };

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      dataModal="purchase-detail"
      closeOnClickOutside={true}
      closeOnEscape={true}
      title="Detalle Compra"
      description={`CÃ³digo: ${purchase.id}`}
      icon={<FileText className="h-5 w-5" />}
      maxWidth="4xl"
      headerColor="primary"
      actions={[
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
          {/* InformaciÃ³n General */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <FileText className="h-5 w-5" />
              InformaciÃ³n General
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-3">
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Proveedor</span>
                <span className="font-medium">
                  {purchase.supplier?.name || purchase.supplierName || "N/A"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Comprador</span>
                <span className="font-medium">
                  {purchase.buyerName ||
                    (purchase.buyer
                      ? `${purchase.buyer.firstName} ${purchase.buyer.lastName}`
                      : "N/A")}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Sucursal</span>
                <span className="font-medium">
                  {purchase.branch?.name || "Sin sucursal"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">
                  Fecha y Hora
                </span>
                <span className="font-medium">
                  {formatDate(purchase.date)} - {formatTime(purchase.date)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">
                  MÃ©todo de Pago
                </span>
                <span className="font-medium capitalize">
                  {purchase.paymentMethod}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Estado</span>
                <span className="font-medium">
                  {getStatusBadge(purchase.status)}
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
                    {purchase.items?.map((item, index) => (
                      <tr
                        key={item.id || `${item.productId}-${index}`}
                        className="hover:bg-muted/50"
                      >
                        <td className="p-2 sm:p-3 text-xs sm:text-sm">
                          {item.product?.name || "Producto eliminado"}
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

            {/* Vista de cards para mÃ³vil */}
            <div className="sm:hidden space-y-3">
              {purchase.items?.map((item, index) => (
                <div
                  key={item.id || `${item.productId}-${index}`}
                  className="border rounded-lg p-3 bg-card"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-medium text-sm leading-tight">
                        {item.product?.name || "Producto eliminado"}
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
                  {formatCurrency(purchase.subtotal)}
                </span>
              </div>
              {purchase.tax > 0 && (
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">Impuesto:</span>
                  <span className="font-medium">
                    {formatCurrency(purchase.tax)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-base sm:text-lg font-bold border-t-2 pt-2 mt-2">
                <span>TOTAL:</span>
                <span>{formatCurrency(purchase.total)}</span>
              </div>
            </div>
          </div>

          {/* Notas */}
          {purchase.notes && (
            <div>
              <h4 className="font-semibold mb-2 text-sm sm:text-base">
                Notas Adicionales
              </h4>
              <div className="bg-muted/50 rounded-lg p-3 sm:p-4 text-xs sm:text-sm whitespace-pre-wrap">
                {purchase.notes}
              </div>
            </div>
          )}
        </div>

        {/* Vista de impresiÃ³n - Solo se muestra al imprimir */}
        <div
          ref={printRef}
          className="hidden print:block p-12 bg-white text-slate-950"
          style={pdfStyles}
        >
          {/* Encabezado de impresiÃ³n */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-center text-slate-800 mb-8">
              Detalle Compra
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

            {/* InformaciÃ³n de contacto */}
            <div className="text-right mb-6 text-slate-700">
              <p className="text-sm font-semibold text-slate-900">
                ING. Edgar Martinez Mamani
              </p>
              <p className="text-sm">Contactos: +591 79960578</p>
            </div>

            {/* InformaciÃ³n de la compra */}
            <div className="grid grid-cols-2 gap-6 mb-6 text-slate-700">
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-slate-500">Proveedor:</p>
                  <p className="font-semibold text-slate-900">
                    {purchase.supplier?.name || purchase.supplierName || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Sucursal:</p>
                  <p className="font-semibold text-slate-900">
                    {purchase.branch?.name || "Sin sucursal"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">MÃ©todo de Pago:</p>
                  <p className="font-semibold text-slate-900 capitalize">
                    {purchase.paymentMethod}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <p className="text-sm text-slate-500">CÃ³digo:</p>
                  <p className="font-semibold text-slate-900">{purchase.id}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Comprador:</p>
                  <p className="font-semibold text-slate-900">
                    {purchase.buyerName ||
                      (purchase.buyer
                        ? `${purchase.buyer.firstName} ${purchase.buyer.lastName}`
                        : "N/A")}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">
                    Fecha y Hora de Compra:
                  </p>
                  <p className="font-semibold text-slate-900">
                    {formatDate(purchase.date)} - {formatTime(purchase.date)}
                  </p>
                </div>
              </div>
            </div>

            {purchase.notes && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-slate-800 mb-3 border-b border-slate-200 pb-2">
                  Notas Adicionales
                </h3>
                <div className="text-slate-700 bg-white border border-slate-200 rounded-lg p-4">
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">
                    {purchase.notes}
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
                    {purchase.items?.map((item, index) => (
                      <tr
                        key={item.id || `${item.productId}-${index}`}
                        className="border-b border-slate-200 hover:bg-slate-50"
                      >
                        <td className="p-4 align-middle font-medium text-slate-900">
                          {item.product?.name || "Producto eliminado"}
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
                    {formatCurrency(purchase.subtotal)}
                  </span>
                </div>
                {purchase.tax > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Impuesto:</span>
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(purchase.tax)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold border-t-2 border-slate-300 pt-2 mt-2">
                  <span className="text-slate-900">TOTAL:</span>
                  <span className="text-slate-900">
                    {formatCurrency(purchase.total)}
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

