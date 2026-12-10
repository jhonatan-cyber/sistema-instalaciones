import { CreditCard, FileText, Package, Wrench } from "lucide-react";
import { formatCurrency, formatDate, formatTime } from "@/lib/format-utils";
import type { Sale } from "@/lib/types";
import {
  getPaymentBreakdown,
  isMixedPayment,
  PaymentMethodDisplay,
  PriceTypeBadge,
  formatPaymentLabel,
} from "./sale-detail-dialog-utils";

interface SaleDetailScreenViewProps {
  sale: Sale;
  salePriceTypeLabel: string | null;
  hasBrand: boolean | undefined;
  hasModel: boolean | undefined;
}

export function SaleDetailScreenView({
  sale,
  salePriceTypeLabel,
  hasBrand,
  hasModel,
}: SaleDetailScreenViewProps) {
  return (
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
              <span className="text-sm text-muted-foreground">Instalador</span>
              <span className="font-medium">
                {sale.installer.firstName} {sale.installer.lastName}
              </span>
            </div>
            {sale.installer.phone && (
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Teléfono</span>
                <span className="font-medium">{sale.installer.phone}</span>
              </div>
            )}
            {sale.installerCommission !== undefined && (
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-sm text-muted-foreground">Comisión</span>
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
                  {new Date(sale.installationScheduledAt).toLocaleTimeString(
                    "es-ES",
                    { hour: "2-digit", minute: "2-digit" },
                  )}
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
                      <div>
                        {item.product?.name || `Producto ${item.productId}`}
                      </div>
                      {(item as { serialNumbers?: string[] }).serialNumbers
                        ?.length ? (
                        <div className="text-[11px] text-muted-foreground mt-1 break-all">
                          S/N: {(item as { serialNumbers?: string[] }).serialNumbers!.join(
                            ", ",
                          )}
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
                    {(item as { serialNumbers?: string[] }).serialNumbers
                      ?.length ? (
                      <p className="text-[11px] text-muted-foreground mt-1 break-all">
                        S/N: {(item as { serialNumbers?: string[] }).serialNumbers!.join(
                          ", ",
                        )}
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
                      <span className="text-muted-foreground">Cantidad:</span>
                      <span className="ml-1 font-medium">{item.quantity}</span>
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
  );
}