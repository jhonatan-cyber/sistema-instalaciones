import type { CashRecord } from "@/lib/types";
import type { CashRecordSale } from "@/hooks/use-cash-record-details";
import { formatCurrency } from "@/lib/format-utils";
import { Separator } from "@/components/ui/separator";
import { parseCashRecordDate } from "@/components/cash/cash-record-details-utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  AlertCircle,
  ArrowRight,
  CreditCard,
  DollarSign,
  Receipt,
  Smartphone,
  User,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";

interface CashRecordSalesSectionsProps {
  salesData: CashRecordSale[];
  totalSales: number;
  uniqueClients: number;
  uniqueSellers: number;
  currentRecord: CashRecord;
  paymentMethods: Record<string, number>;
  cashOnHand: number;
}

export function CashRecordSalesSections({
  salesData,
  totalSales,
  uniqueClients,
  uniqueSellers,
  currentRecord,
  paymentMethods,
  cashOnHand,
}: CashRecordSalesSectionsProps) {
  return (
    <>
      <div className="mb-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Receipt className="h-4 w-4" /> Estadísticas de Ventas
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 bg-muted/30 rounded-lg border min-h-20 flex flex-col justify-center">
            <div className="flex items-center text-muted-foreground text-xs uppercase font-semibold mb-1">
              <Receipt className="mr-1 h-3 w-3 shrink-0" />
              <span className="truncate">Total Ventas</span>
            </div>
            <p className="font-semibold text-sm sm:text-base wrap-break-word">
              {salesData.length}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {salesData.filter((sale) => sale.status === "cancelada").length}{" "}
              cancelada
              {salesData.filter((sale) => sale.status === "cancelada")
                .length !== 1
                ? "s"
                : ""}
            </p>
          </div>
          <div className="p-3 bg-muted/30 rounded-lg border min-h-20 flex flex-col justify-center">
            <div className="flex items-center text-muted-foreground text-xs uppercase font-semibold mb-1">
              <DollarSign className="mr-1 h-3 w-3 shrink-0" />
              <span className="truncate">Monto Total</span>
            </div>
            <p className="font-semibold text-sm sm:text-base wrap-break-word">
              {formatCurrency(totalSales)}
            </p>
          </div>
          <div className="p-3 bg-muted/30 rounded-lg border min-h-20 flex flex-col justify-center">
            <div className="flex items-center text-muted-foreground text-xs uppercase font-semibold mb-1">
              <Users className="mr-1 h-3 w-3 shrink-0" />
              <span className="truncate">Clientes Únicos</span>
            </div>
            <p className="font-semibold text-sm sm:text-base wrap-break-word">
              {uniqueClients}
            </p>
          </div>
          <div className="p-3 bg-muted/30 rounded-lg border min-h-20 flex flex-col justify-center">
            <div className="flex items-center text-muted-foreground text-xs uppercase font-semibold mb-1">
              <User className="mr-1 h-3 w-3 shrink-0" />
              <span className="truncate">Vendedores</span>
            </div>
            <p className="font-semibold text-sm sm:text-base wrap-break-word">
              {uniqueSellers}
            </p>
          </div>
        </div>
      </div>

      <Separator />

      <div className="mb-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Receipt className="h-4 w-4" /> Detalle de Ventas ({salesData.length})
        </h3>
        {salesData.length > 0 ? (
          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-2 font-semibold">#</th>
                    <th className="text-left p-2 font-semibold">
                      Fecha y Hora
                    </th>
                    <th className="text-left p-2 font-semibold">Cliente</th>
                    <th className="text-right p-2 font-semibold">Total</th>
                    <th className="text-left p-2 font-semibold">Pago</th>
                    <th className="text-left p-2 font-semibold">Vendedor</th>
                    <th className="text-center p-2 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {salesData.map((sale, index) => (
                    <tr
                      key={sale.id}
                      className={`border-t hover:bg-muted/30 ${sale.status === "cancelada" ? "opacity-60 bg-red-50/50 dark:bg-red-950/20" : ""}`}
                    >
                      <td className="p-2">{index + 1}</td>
                      <td className="p-2">
                        {sale.date
                          ? format(
                              parseCashRecordDate(sale.date),
                              "dd/MM/yyyy HH:mm",
                              { locale: es },
                            )
                          : "-"}
                      </td>
                      <td className="p-2">{sale.clientName || "Cliente"}</td>
                      <td
                        className={`p-2 text-right font-semibold ${sale.status === "cancelada" ? "line-through text-red-600" : ""}`}
                      >
                        {formatCurrency(sale.total)}
                      </td>
                      <td className="p-2">
                        <span className="inline-flex items-center gap-1">
                          {sale.paymentMethod === "efectivo" && (
                            <DollarSign className="h-3 w-3" />
                          )}
                          {sale.paymentMethod === "transferencia" && (
                            <ArrowRight className="h-3 w-3" />
                          )}
                          {sale.paymentMethod === "tarjeta" && (
                            <CreditCard className="h-3 w-3" />
                          )}
                          {sale.paymentMethod === "qr" && (
                            <Smartphone className="h-3 w-3" />
                          )}
                          {sale.paymentMethod === "crédito" && (
                            <Receipt className="h-3 w-3" />
                          )}
                          {sale.paymentMethod === "mixto" && (
                            <CreditCard className="h-3 w-3" />
                          )}
                          {Array.isArray(sale.payments) &&
                          sale.payments.length > 1
                            ? sale.payments
                                .map(
                                  (payment) =>
                                    `${payment.method} ${formatCurrency(payment.amount)}`,
                                )
                                .join(" + ")
                            : sale.paymentMethod || "efectivo"}
                        </span>
                      </td>
                      <td className="p-2">{sale.sellerName || "N/A"}</td>
                      <td className="p-2 text-center">
                        {sale.status === "cancelada" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full text-xs font-medium">
                            <XCircle className="h-3 w-3" /> Cancelada
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full text-xs font-medium">
                            Completada
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground border rounded-lg">
            <AlertCircle className="h-8 w-8 mx-auto mb-2" />
            <p>No hay ventas registradas en esta caja</p>
          </div>
        )}
      </div>

      <Separator />

      <div className="mb-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Wallet className="h-4 w-4" /> ¿Dónde está el dinero?
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          Desglose de métodos de pago por donde se efectuó la venta
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg border border-green-200 min-h-[70px]">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <DollarSign className="h-5 w-5 text-green-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-green-700">Efectivo</p>
                <p className="text-xs text-green-600/70">
                  {currentRecord.metadata?.paymentMethods?.efectivo?.count || 0}{" "}
                  venta(s)
                </p>
              </div>
            </div>
            <span className="font-bold text-green-600 text-base ml-2 shrink-0">
              {formatCurrency(cashOnHand)}
            </span>
          </div>
          <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg border border-blue-200 min-h-[70px]">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <ArrowRight className="h-5 w-5 text-blue-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-blue-700">
                  Transferencia Bancaria
                </p>
                <p className="text-xs text-blue-600/70">
                  {currentRecord.metadata?.paymentMethods?.transferencia
                    ?.count || 0}{" "}
                  venta(s)
                </p>
              </div>
            </div>
            <span className="font-bold text-blue-600 text-base ml-2 shrink-0">
              {formatCurrency(paymentMethods.transferencia || 0)}
            </span>
          </div>
          <div className="flex justify-between items-center p-4 bg-purple-50 rounded-lg border border-purple-200 min-h-[70px]">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <CreditCard className="h-5 w-5 text-purple-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-purple-700">Tarjeta</p>
                <p className="text-xs text-purple-600/70">
                  {currentRecord.metadata?.paymentMethods?.tarjeta?.count || 0}{" "}
                  venta(s)
                </p>
              </div>
            </div>
            <span className="font-bold text-purple-600 text-base ml-2 shrink-0">
              {formatCurrency(paymentMethods.tarjeta || 0)}
            </span>
          </div>
          <div className="flex justify-between items-center p-4 bg-orange-50 rounded-lg border border-orange-200 min-h-[70px]">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Smartphone className="h-5 w-5 text-orange-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-orange-700">QR/Móvil</p>
                <p className="text-xs text-orange-600/70">
                  {currentRecord.metadata?.paymentMethods?.qr?.count || 0}{" "}
                  venta(s)
                </p>
              </div>
            </div>
            <span className="font-bold text-orange-600 text-base ml-2 shrink-0">
              {formatCurrency(paymentMethods.qr || 0)}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
