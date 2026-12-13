import type { CashRecord, Expense, Purchase } from "@/lib/types";
import type { CashRecordSale } from "@/hooks/use-cash-record-details";
import { formatCurrency } from "@/lib/format-utils";
import { parseCashRecordDate } from "@/components/cash/cash-record-details-utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowRight,
  Building2,
  Receipt,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface CashRecordActivitySectionsProps {
  currentRecord: CashRecord;
  salesData: CashRecordSale[];
  completedSales: CashRecordSale[];
  expensesData: Expense[];
  purchasesData: Purchase[];
  totalSales: number;
  totalEgresos: number;
}

export function CashRecordActivitySections({
  currentRecord,
  salesData,
  completedSales,
  expensesData,
  purchasesData,
  totalSales,
  totalEgresos,
}: CashRecordActivitySectionsProps) {
  return (
    <>
      <div className="mb-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-green-600" /> Ingresos
        </h3>
        <div className="border rounded-lg p-4 bg-green-50/50 dark:bg-green-950/30">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">
                Saldo Inicial
              </span>
              <span className="font-semibold">
                {formatCurrency(currentRecord.openingBalance)}
              </span>
            </div>
            <div className="border-t border-green-200 dark:border-green-900 pt-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">
                  Ventas (Total)
                </span>
                <span className="font-semibold text-green-600">
                  {formatCurrency(totalSales)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {salesData.length} venta{salesData.length !== 1 ? "s" : ""} (
                {completedSales.length} completada
                {completedSales.length !== 1 ? "s" : ""},{" "}
                {salesData.filter((sale) => sale.status === "cancelada").length}{" "}
                cancelada
                {salesData.filter((sale) => sale.status === "cancelada")
                  .length !== 1
                  ? "s"
                  : ""}
                )
              </p>
            </div>
            <div className="border-t border-green-200 dark:border-green-900 pt-3">
              <div className="flex justify-between items-center font-bold text-lg">
                <span>Ingresos Totales</span>
                <span className="text-green-600">
                  {formatCurrency(totalSales)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Total de todas las ventas registradas
              </p>
            </div>
          </div>
        </div>
      </div>
      <Separator />
      <div className="mb-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <TrendingDown className="h-4 w-4 text-red-600" /> Egresos
        </h3>
        <div className="border rounded-lg p-4 bg-red-50/50 dark:bg-red-950/30">
          <div className="space-y-3">
            {expensesData.length > 0 || purchasesData.length > 0 ? (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    Total Egresos
                  </span>
                  <span className="font-semibold text-red-600">
                    {formatCurrency(totalEgresos)}
                  </span>
                </div>
                {expensesData.length > 0 && (
                  <div className="border-t border-red-200 dark:border-red-900 pt-3 mt-3">
                    <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                      <Receipt className="h-3 w-3" /> {expensesData.length}{" "}
                      gasto{expensesData.length !== 1 ? "s" : ""}:
                    </p>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {expensesData.map((expense) => (
                        <div
                          key={expense.id}
                          className="text-sm p-3 bg-background rounded border border-red-100 dark:border-red-900"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex-1">
                              <p className="font-bold text-red-600">
                                {expense.description}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {expense.category} •{" "}
                                {format(
                                  parseCashRecordDate(expense.date),
                                  "HH:mm",
                                )}
                              </p>
                            </div>
                            <span className="font-bold text-red-600 ml-2 shrink-0">
                              {formatCurrency(expense.amount)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {purchasesData.length > 0 && (
                  <div className="border-t border-red-200 dark:border-red-900 pt-3 mt-3">
                    <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                      <Building2 className="h-3 w-3" /> {purchasesData.length}{" "}
                      compra{purchasesData.length !== 1 ? "s" : ""}:
                    </p>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {purchasesData.map((purchase) => (
                        <div
                          key={purchase.id}
                          className="text-sm p-3 bg-background rounded border border-red-100 dark:border-red-900"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex-1">
                              <p className="font-bold text-red-600">
                                {purchase.supplier?.name ||
                                  "Proveedor no disponible"}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {format(
                                  parseCashRecordDate(purchase.date),
                                  "HH:mm",
                                )}{" "}
                                • {purchase.items.length} producto
                                {purchase.items.length !== 1 ? "s" : ""}
                              </p>
                              {purchase.items.length > 0 && (
                                <div className="mt-2 text-xs space-y-1 bg-muted/30 p-2 rounded">
                                  {purchase.items.map((item, index) => (
                                    <div
                                      key={index}
                                      className="flex justify-between"
                                    >
                                      <span>
                                        {item.product?.name ||
                                          `Producto ${index + 1}`}
                                      </span>
                                      <span className="text-muted-foreground">
                                        {item.quantity} ×{" "}
                                        {formatCurrency(item.price)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                            <span className="font-bold text-red-600 ml-2 shrink-0">
                              {formatCurrency(purchase.total)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {currentRecord.metadata?.refunds &&
                  currentRecord.metadata.refunds.length > 0 && (
                    <div className="border-t border-red-200 dark:border-red-900 pt-3 mt-3">
                      <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                        <ArrowRight className="h-3 w-3" />{" "}
                        {currentRecord.metadata.refunds.length} devolucion
                        {currentRecord.metadata.refunds.length !== 1
                          ? "es"
                          : ""}
                        :
                      </p>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {currentRecord.metadata.refunds.map((refund, index) => (
                          <div
                            key={index}
                            className="text-sm p-3 bg-background rounded border border-red-100 dark:border-red-900"
                          >
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <p className="font-bold text-red-600">
                                  {refund.clientName}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {format(
                                    parseCashRecordDate(
                                      refund.timestamp ?? new Date(),
                                    ),
                                    "dd/MM/yyyy HH:mm",
                                    { locale: es },
                                  )}
                                </p>
                              </div>
                              <span className="font-bold text-red-600 ml-2 shrink-0">
                                {formatCurrency(refund.amount ?? 0)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </>
            ) : (
              <div className="text-center py-4 text-muted-foreground">
                <p className="text-sm">No hay egresos registrados</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
