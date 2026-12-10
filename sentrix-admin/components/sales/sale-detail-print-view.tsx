import Image from "next/image";
import type { CSSProperties, RefObject } from "react";
import { formatCurrency, formatDate, formatTime } from "@/lib/format-utils";
import type { Sale } from "@/lib/types";
import { getPriceTypeLabel, PaymentMethodDisplay } from "./sale-detail-dialog-utils";

interface SaleDetailPrintViewProps {
  sale: Sale;
  salePriceTypeLabel: string | null;
  hasBrand: boolean | undefined;
  hasModel: boolean | undefined;
  printRef: RefObject<HTMLDivElement | null>;
}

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
} as CSSProperties;

export function SaleDetailPrintView({
  sale,
  salePriceTypeLabel,
  hasBrand,
  hasModel,
  printRef,
}: SaleDetailPrintViewProps) {
  return (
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
                <span className="text-slate-600">Costo de Instalación:</span>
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
  );
}