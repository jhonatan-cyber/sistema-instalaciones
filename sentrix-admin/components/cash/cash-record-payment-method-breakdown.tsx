import type { CashRecord } from "@/lib/types";
import { formatCurrency } from "@/lib/format-utils";
import {
  AlertCircle,
  ArrowRight,
  CreditCard,
  DollarSign,
  Receipt,
  Smartphone,
} from "lucide-react";
import type { ReactNode } from "react";

interface CashRecordPaymentMethodBreakdownProps {
  currentRecord: CashRecord;
  totalSales: number;
  availablePaymentMethods: Record<string, number>;
  totalAvailableByMethod: number;
  cashSales: number;
  recordedCashOutgoings: number;
}

export function CashRecordPaymentMethodBreakdown({
  currentRecord,
  totalSales,
  availablePaymentMethods,
  totalAvailableByMethod,
  cashSales,
  recordedCashOutgoings,
}: CashRecordPaymentMethodBreakdownProps) {
  return (
    <div className="mb-6">
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <CreditCard className="h-4 w-4" /> Distribución por Métodos de Pago
      </h3>
      {totalSales > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Object.entries(availablePaymentMethods).map(([method, amount]) => {
            const percentage =
              totalAvailableByMethod > 0
                ? ((amount / totalAvailableByMethod) * 100).toFixed(1)
                : "0.0";
            const count =
              currentRecord.metadata?.paymentMethods?.[method]?.count || 0;
            const hasOpeningBalance =
              method === "efectivo" && currentRecord.openingBalance > 0;
            const salesAmount = method === "efectivo" ? cashSales : amount;
            const methodConfig: Record<
              string,
              {
                icon: ReactNode;
                label: string;
                bg: string;
                border: string;
                text: string;
                badge: string;
              }
            > = {
              efectivo: {
                icon: <DollarSign className="h-5 w-5" />,
                label: "Efectivo",
                bg: "bg-green-50 dark:bg-green-950/30",
                border: "border-green-200 dark:border-green-900",
                text: "text-green-700 dark:text-green-300",
                badge:
                  "bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400",
              },
              qr: {
                icon: <Smartphone className="h-5 w-5" />,
                label: "QR / Móvil",
                bg: "bg-orange-50 dark:bg-orange-950/30",
                border: "border-orange-200 dark:border-orange-900",
                text: "text-orange-700 dark:text-orange-300",
                badge:
                  "bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-400",
              },
              tarjeta: {
                icon: <CreditCard className="h-5 w-5" />,
                label: "Tarjeta",
                bg: "bg-purple-50 dark:bg-purple-950/30",
                border: "border-purple-200 dark:border-purple-900",
                text: "text-purple-700 dark:text-purple-300",
                badge:
                  "bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-400",
              },
              transferencia: {
                icon: <ArrowRight className="h-5 w-5" />,
                label: "Transferencia",
                bg: "bg-blue-50 dark:bg-blue-950/30",
                border: "border-blue-200 dark:border-blue-900",
                text: "text-blue-700 dark:text-blue-300",
                badge:
                  "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400",
              },
            };
            const config = methodConfig[method] || {
              icon: <Receipt className="h-5 w-5" />,
              label: method,
              bg: "bg-muted/30",
              border: "border-border",
              text: "text-foreground",
              badge: "bg-muted text-muted-foreground",
            };

            return (
              <div
                key={method}
                className={`rounded-xl border ${config.border} ${config.bg} p-4 transition-all hover:shadow-md`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`flex items-center gap-2 ${config.text}`}>
                    {config.icon}
                    <span className="font-semibold text-sm">
                      {config.label}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${config.badge}`}
                  >
                    {percentage}%
                  </span>
                </div>
                <p className={`text-xl font-bold mb-2 ${config.text}`}>
                  {formatCurrency(amount)}
                </p>
                <div className="space-y-1.5 text-xs">
                  {hasOpeningBalance ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Apertura</span>
                        <span className="font-medium">
                          {formatCurrency(currentRecord.openingBalance)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Ventas</span>
                        <span className="font-medium">
                          {formatCurrency(salesAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Egresos</span>
                        <span className="font-medium text-red-600">
                          -{formatCurrency(recordedCashOutgoings)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Ventas</span>
                      <span className="font-medium">
                        {formatCurrency(salesAmount)}
                      </span>
                    </div>
                  )}
                </div>
                {count > 0 && (
                  <div className="mt-3 pt-2 border-t border-current/10">
                    <span className="text-xs text-muted-foreground">
                      {count} venta{count !== 1 ? "s" : ""}
                    </span>
                  </div>
                )}
                {amount > 0 && (
                  <div className="mt-3 w-full bg-current/10 rounded-full h-1">
                    <div
                      className={`h-1 rounded-full transition-all ${config.text.replace("dark:text-", "bg-").replace("-700", "-500").replace("-300", "-400")}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground border rounded-lg">
          <AlertCircle className="h-8 w-8 mx-auto mb-2" />
          No hay ventas registradas aún
        </div>
      )}
    </div>
  );
}
