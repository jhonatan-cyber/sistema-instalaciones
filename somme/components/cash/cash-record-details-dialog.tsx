"use client";

import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format-utils";
import { ModalLayout } from "@/components/ui/modal-layout";
import type { CashRecord } from "@/lib/types";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Separator } from "@/components/ui/separator";
import {
  Wallet,
  Calendar,
  User,
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileText,
  CreditCard,
  Smartphone,
  Building2,
  Receipt,
  Users,
  ArrowRight,
  AlertCircle,
  Download,
  Eye,
  Calculator,
  XCircle,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useToast } from "../../hooks/use-toast";
import { Input } from "@/components/ui/input";
import { useCashRecordDetails } from "@/hooks/use-cash-record-details";
import { allocateSalePayments } from "@/modules/cash/domain/cash-income";
import { calculateCashOnHand } from "@/modules/cash/domain/cash-ledger";

interface CashRecordDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: CashRecord | null;
  onRecordUpdate?: (updatedRecord: CashRecord) => void;
}

interface SaleData {
  id: string;
  date: string;
  total: number;
  paymentMethod: string;
  clientId: string;
  clientName: string;
  sellerUserId: string;
  sellerName: string;
  status: string;
  cashRecordId?: string;
}

interface ExpenseData {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: string;
}

interface PurchaseData {
  id: string;
  date: string;
  total: number;
  supplier: {
    name: string;
  };
  items: Array<{
    id: string;
    quantity: number;
    price: number;
    subtotal: number;
    product: {
      name: string;
    };
  }>;
}

// Función helper para parsear fechas sin desplazamiento de zona horaria
const parseDate = (dateString: Date | string): Date => {
  if (dateString instanceof Date) return dateString;

  // Si es string en formato YYYY-MM-DD o YYYY-MM-DDTHH:mm:ss
  if (typeof dateString === "string") {
    // Extraer la parte de fecha
    const datePart = dateString.split("T")[0];
    if (datePart && datePart.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = datePart.split("-").map(Number);
      return new Date(year, month - 1, day);
    }
  }

  return new Date(dateString);
};

export function CashRecordDetailsDialog({
  open,
  onOpenChange,
  record,
  onRecordUpdate,
}: CashRecordDetailsDialogProps) {
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [editingDate, setEditingDate] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [currentRecord, setCurrentRecord] = useState<CashRecord | null>(record);
  const { toast } = useToast();
  const {
    sales: salesData,
    expenses: expensesData,
    purchases: purchasesData,
    updateCashRecordDate,
    downloadReport: downloadCashReport,
  } = useCashRecordDetails(currentRecord, open);

  useEffect(() => {
    if (record && open) {
      setCurrentRecord(record);
      setNewDate(format(parseDate(record.date), "yyyy-MM-dd"));
    }
  }, [record, open]);

  // Calcular distribución por métodos de pago desde las ventas reales (fuente única)
  const completedSales = useMemo(
    () => salesData.filter((s) => s.status === "completada"),
    [salesData],
  );

  const paymentMethods = useMemo(() => {
    const methods: Record<string, number> = {};
    for (const sale of completedSales) {
      const allocation = allocateSalePayments({
        paymentMethod: sale.paymentMethod,
        payments: sale.payments ?? null,
        total: sale.total,
      });
      for (const [method, amount] of Object.entries(allocation)) {
        methods[method] = (methods[method] || 0) + amount;
      }
    }
    return methods;
  }, [completedSales]);

  const totalSales = useMemo(() => {
    return completedSales.reduce((sum, sale) => sum + sale.total, 0);
  }, [completedSales]);

  const recordedCashOutgoings = Number(currentRecord?.cashExpenses || 0);
  const cashSales = paymentMethods.efectivo || 0;
  const calculatedCashOnHand = calculateCashOnHand(
    currentRecord?.openingBalance || 0,
    cashSales,
    recordedCashOutgoings,
  );
  // Una caja cerrada debe mostrar el efectivo contado al cierre. El cálculo
  // sigue siendo útil mientras la caja permanece abierta.
  const cashOnHand =
    currentRecord?.status === "closed"
      ? Number(currentRecord.closingBalance || 0)
      : calculatedCashOnHand;
  const availablePaymentMethods = useMemo(
    () => ({ ...paymentMethods, efectivo: cashOnHand }),
    [paymentMethods, cashOnHand],
  );
  const totalAvailableByMethod = useMemo(
    () => Object.values(availablePaymentMethods).reduce((sum, amount) => sum + amount, 0),
    [availablePaymentMethods],
  );

  const uniqueClients = useMemo(() => {
    // Solo contar clientes de ventas completadas
    return new Set(
      salesData
        .filter(sale => sale.status === "completada")
        .map((sale) => sale.clientId)
    ).size;
  }, [salesData]);

  const uniqueSellers = useMemo(() => {
    // Solo contar vendedores de ventas completadas
    return new Set(
      salesData
        .filter(sale => sale.status === "completada")
        .map((sale) => sale.sellerUserId)
    ).size;
  }, [salesData]);

  // Monto completado = totalSales (ventas completadas)
  const montoCompletado = totalSales;

  // Monto anulado (ventas canceladas)
  const montoAnulado = useMemo(() => {
    // Calcular desde las ventas canceladas en salesData
    const cancelledSalesTotal = salesData
      .filter(sale => sale.status === "cancelada")
      .reduce((sum, sale) => sum + sale.total, 0);
    
    // También incluir refunds de metadata si existen
    const refunds =
      (
        currentRecord?.metadata as
          | { refunds?: Array<{ amount?: number }> }
          | null
          | undefined
      )?.refunds || [];
    const refundsTotal = refunds.reduce(
      (sum, refund) => sum + (refund.amount || 0),
      0,
    );
    
    return cancelledSalesTotal + refundsTotal;
  }, [salesData, currentRecord]);

  // Total de gastos
  const totalExpenses = useMemo(() => {
    return expensesData.reduce((sum, expense) => sum + expense.amount, 0);
  }, [expensesData]);

  // Total de compras
  const totalPurchases = useMemo(() => {
    return purchasesData.reduce((sum, purchase) => sum + purchase.total, 0);
  }, [purchasesData]);

  // Monto total (completado + anulado)
  const montoTotal = useMemo(() => {
    return montoCompletado + montoAnulado;
  }, [montoCompletado, montoAnulado]);

  // Monto final (total - anulado)
  const montoFinal = useMemo(() => {
    return montoTotal - montoAnulado;
  }, [montoTotal, montoAnulado]);

  // El saldo se calcula desde los movimientos detallados del día,
  // no desde los campos legacy cashExpenses/closingBalance.
  const totalEgresos = useMemo(() => {
    return totalExpenses + totalPurchases + montoAnulado;
  }, [totalExpenses, totalPurchases, montoAnulado]);

  // El saldo neto representa dónde está todo el dinero al final de la caja.
  // Por eso debe coincidir con la suma de efectivo, QR, tarjeta y transferencia.
  const saldoNetoFinal = totalAvailableByMethod;

  async function updateDate() {
    if (!currentRecord || !newDate) return;

    try {
      const updatedRecord = await updateCashRecordDate(newDate);

      // Actualizar el estado local con la nueva fecha
      const updatedCurrentRecord = {
        ...currentRecord,
        date: updatedRecord.date,
      };
      setCurrentRecord(updatedCurrentRecord);

      // Actualizar también el newDate para que el input muestre la fecha correcta
      setNewDate(format(parseDate(updatedRecord.date), "yyyy-MM-dd"));

      // Notificar al componente padre si existe el callback
      if (onRecordUpdate) {
        onRecordUpdate(updatedRecord);
      }

      toast({
        title: "Fecha actualizada",
        description: "La fecha se actualizó correctamente",
      });

      setEditingDate(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar la fecha",
        variant: "destructive",
      });
    }
  }

  async function downloadReport() {
    if (!currentRecord) return;

    try {
      setDownloadingReport(true);
      const blob = await downloadCashReport();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `reporte-caja-${format(parseDate(currentRecord.date), "yyyy-MM-dd", { locale: es })}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast({
        title: "Reporte descargado exitosamente",
        description: "El PDF ha sido generado y descargado",
      });
    } catch (error) {
      toast({
        title: "Error al generar reporte",
        description: "No se pudo generar el PDF. " + (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setDownloadingReport(false);
    }
  }

  if (!currentRecord) return null;

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Detalles Completos del Registro de Caja"
      description={`Sucursal: ${currentRecord.branchName || "Sin sucursal"} • Fecha: ${format(parseDate(currentRecord.date), "dd/MM/yyyy", { locale: es })}`}
      icon={<Eye className="h-5 w-5" />}
      maxWidth="5xl"
      headerColor="primary"
      actions={[
        {
          label: "Cerrar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          className: "rounded-full px-8",
        },
        {
          label: downloadingReport ? "Generando..." : "Descargar PDF",
          onClick: downloadReport,
          disabled: downloadingReport,
          loading: downloadingReport,
          className: "rounded-full px-8 bg-primary hover:bg-primary/90",
        },
      ]}
    >
      <div className="modal-body-scroll overflow-y-auto flex-1 px-6 py-4">
        {/* Información Principal */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 mb-4 sm:mb-6">
          <div className="space-y-1">
            <div className="flex items-center text-muted-foreground text-[10px] sm:text-xs uppercase font-semibold">
              <FileText className="mr-1 h-3 w-3 shrink-0" /> Código Caja
            </div>
            <p className="font-bold text-xs sm:text-base bg-primary/10 px-2 py-1 rounded">
              {currentRecord.cashCode || "N/A"}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center text-muted-foreground text-[10px] sm:text-xs uppercase font-semibold">
              <Calendar className="mr-1 h-3 w-3 shrink-0" /> Fecha
            </div>
            <p className="font-medium text-xs sm:text-base">
              {format(parseDate(currentRecord.date), "dd/MM/yy", {
                locale: es,
              })}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center text-muted-foreground text-[10px] sm:text-xs uppercase font-semibold">
              <User className="mr-1 h-3 w-3 shrink-0" /> Apertura
            </div>
            <p
              className="font-medium text-xs sm:text-base truncate"
              title={
                currentRecord.user
                  ? `${currentRecord.user.firstName} ${currentRecord.user.lastName}`
                  : currentRecord.userName || "N/A"
              }
            >
              {currentRecord.user
                ? `${currentRecord.user.firstName.split(" ")[0]} ${currentRecord.user.lastName.split(" ")[0]}`
                : currentRecord.userName?.split(" ")[0] || "N/A"}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center text-muted-foreground text-[10px] sm:text-xs uppercase font-semibold">
              <Building2 className="mr-1 h-3 w-3 shrink-0" /> Sucursal
            </div>
            <p
              className="font-medium text-xs sm:text-base truncate"
              title={currentRecord.branchName || "Sin sucursal"}
            >
              {currentRecord.branchName || "N/A"}
            </p>
          </div>
        </div>

        <Separator />

        {/* Ingresos */}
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
                  </span>                      <span className="font-semibold text-green-600">
                      {formatCurrency(totalSales)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {salesData.length} venta{salesData.length !== 1 ? "s" : ""} ({completedSales.length} completada{completedSales.length !== 1 ? "s" : ""}, {salesData.filter(s => s.status === "cancelada").length} cancelada{salesData.filter(s => s.status === "cancelada").length !== 1 ? "s" : ""})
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

        {/* Egresos */}
        <div className="mb-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-red-600" /> Egresos
          </h3>
          <div className="border rounded-lg p-4 bg-red-50/50 dark:bg-red-950/30">
            <div className="space-y-3">
              {expensesData.length > 0 ||
              purchasesData.length > 0 ? (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      Total Egresos
                    </span>
                    <span className="font-semibold text-red-600">
                      {formatCurrency(totalEgresos)}
                    </span>
                  </div>

                  {/* Gastos */}
                  {expensesData.length > 0 && (
                    <div className="border-t border-red-200 dark:border-red-900 pt-3 mt-3">
                      <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                        <Receipt className="h-3 w-3" />
                        {expensesData.length} gasto{expensesData.length !== 1 ? "s" : ""}:
                      </p>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {expensesData.map((expense) => (
                          <div
                            key={expense.id}
                            className="text-sm p-3 bg-background rounded border border-red-100 dark:border-red-900"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex-1">
                                <p className="font-bold text-red-600">{expense.description}</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {expense.category} • {format(parseDate(expense.date), "HH:mm")}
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

                  {/* Compras */}
                  {purchasesData.length > 0 && (
                    <div className="border-t border-red-200 dark:border-red-900 pt-3 mt-3">
                      <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {purchasesData.length} compra{purchasesData.length !== 1 ? "s" : ""}:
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
                                  {purchase.supplier?.name || "Proveedor no disponible"}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {format(parseDate(purchase.date), "HH:mm")} • {purchase.items.length} producto{purchase.items.length !== 1 ? "s" : ""}
                                </p>
                                {purchase.items.length > 0 && (
                                  <div className="mt-2 text-xs space-y-1 bg-muted/30 p-2 rounded">
                                    {purchase.items.map((item, idx: number) => (
                                      <div key={idx} className="flex justify-between">
                                        <span>{item.product?.name || `Producto ${idx + 1}`}</span>
                                        <span className="text-muted-foreground">
                                          {item.quantity} × {formatCurrency(item.price)}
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

                  {/* Devoluciones */}
                  {currentRecord.metadata?.refunds &&
                  currentRecord.metadata.refunds.length > 0 && (
                    <div className="border-t border-red-200 dark:border-red-900 pt-3 mt-3">
                      <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                        <ArrowRight className="h-3 w-3" />
                        {currentRecord.metadata.refunds.length}{" "}
                        devolucion
                        {currentRecord.metadata.refunds.length !== 1
                          ? "es"
                          : ""}
                        :
                      </p>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {currentRecord.metadata.refunds.map(
                          (refund, idx: number) => (
                            <div
                              key={idx}
                              className="text-sm p-3 bg-background rounded border border-red-100 dark:border-red-900"
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <p className="font-bold text-red-600">{refund.clientName}</p>
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {format(parseDate(refund.timestamp ?? new Date()), "dd/MM/yyyy HH:mm", { locale: es })}
                                  </p>
                                </div>
                                <span className="font-bold text-red-600 ml-2 shrink-0">
                                  {formatCurrency(refund.amount ?? 0)}
                                </span>
                              </div>
                            </div>
                          ),
                        )}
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

        {/* Resumen de Montos */}
        <div className="mb-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Wallet className="h-4 w-4" /> Resumen de Montos
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Monto Total */}
            <div className="p-4 bg-blue-50/50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-900">
              <div className="flex items-center text-blue-600 dark:text-blue-400 text-xs uppercase font-semibold mb-2">
                <Calculator className="mr-1 h-3 w-3 shrink-0" />
                <span className="truncate">Ingresos</span>
              </div>
              <p className="font-bold text-lg text-blue-700 dark:text-blue-300">
                {formatCurrency(montoCompletado)}
              </p>
            </div>

            {/* Gastos */}
            <div className="p-4 bg-orange-50/50 dark:bg-orange-950/30 rounded-lg border border-orange-200 dark:border-orange-900">
              <div className="flex items-center text-orange-600 dark:text-orange-400 text-xs uppercase font-semibold mb-2">
                <Receipt className="mr-1 h-3 w-3 shrink-0" />
                <span className="truncate">Gastos</span>
              </div>
              <p className="font-bold text-lg text-orange-700 dark:text-orange-300">
                {formatCurrency(totalExpenses)}
              </p>
            </div>

            {/* Compras */}
            <div className="p-4 bg-yellow-50/50 dark:bg-yellow-950/30 rounded-lg border border-yellow-200 dark:border-yellow-900">
              <div className="flex items-center text-yellow-600 dark:text-yellow-400 text-xs uppercase font-semibold mb-2">
                <Building2 className="mr-1 h-3 w-3 shrink-0" />
                <span className="truncate">Compras</span>
              </div>
              <p className="font-bold text-lg text-yellow-700 dark:text-yellow-300">
                {formatCurrency(totalPurchases)}
              </p>
            </div>

            {/* Monto Anulado */}
            <div className="p-4 bg-red-50/50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-900">
              <div className="flex items-center text-red-600 dark:text-red-400 text-xs uppercase font-semibold mb-2">
                <TrendingDown className="mr-1 h-3 w-3 shrink-0" />
                <span className="truncate">Ventas Canceladas</span>
              </div>
              <p className="font-bold text-lg text-red-700 dark:text-red-300">
                {formatCurrency(montoAnulado)}
              </p>
            </div>

            {/* Monto Final */}
            <div className="p-4 bg-green-50/50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-900 lg:col-span-4 sm:col-span-2">
              <div className="flex items-center text-green-600 dark:text-green-400 text-xs uppercase font-semibold mb-2">
                <Wallet className="mr-1 h-3 w-3 shrink-0" />
                <span className="truncate">Saldo Neto Final</span>
              </div>
              <p className="font-bold text-lg text-green-700 dark:text-green-300">
                {formatCurrency(saldoNetoFinal)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                = Efectivo + QR + Tarjeta + Transferencia
              </p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Distribución por Métodos de Pago */}
        <div className="mb-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <CreditCard className="h-4 w-4" /> Distribución por Métodos de Pago
          </h3>
          {totalSales > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(availablePaymentMethods).map(([method, amount]) => {
                const percentage =
                  totalAvailableByMethod > 0
                    ? (((amount as number) / totalAvailableByMethod) * 100).toFixed(1)
                    : "0.0";
                const count = currentRecord?.metadata?.paymentMethods?.[method]?.count || 0;
                const hasOpeningBalance = method === "efectivo" && (currentRecord?.openingBalance || 0) > 0;
                const salesAmount = method === "efectivo" ? cashSales : amount as number;

                const methodConfig: Record<string, { icon: React.ReactNode; label: string; bg: string; border: string; text: string; badge: string }> = {
                  efectivo: {
                    icon: <DollarSign className="h-5 w-5" />,
                    label: "Efectivo",
                    bg: "bg-green-50 dark:bg-green-950/30",
                    border: "border-green-200 dark:border-green-900",
                    text: "text-green-700 dark:text-green-300",
                    badge: "bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400",
                  },
                  qr: {
                    icon: <Smartphone className="h-5 w-5" />,
                    label: "QR / Móvil",
                    bg: "bg-orange-50 dark:bg-orange-950/30",
                    border: "border-orange-200 dark:border-orange-900",
                    text: "text-orange-700 dark:text-orange-300",
                    badge: "bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-400",
                  },
                  tarjeta: {
                    icon: <CreditCard className="h-5 w-5" />,
                    label: "Tarjeta",
                    bg: "bg-purple-50 dark:bg-purple-950/30",
                    border: "border-purple-200 dark:border-purple-900",
                    text: "text-purple-700 dark:text-purple-300",
                    badge: "bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-400",
                  },
                  transferencia: {
                    icon: <ArrowRight className="h-5 w-5" />,
                    label: "Transferencia",
                    bg: "bg-blue-50 dark:bg-blue-950/30",
                    border: "border-blue-200 dark:border-blue-900",
                    text: "text-blue-700 dark:text-blue-300",
                    badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400",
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
                    {/* Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className={`flex items-center gap-2 ${config.text}`}>
                        {config.icon}
                        <span className="font-semibold text-sm">{config.label}</span>
                      </div>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${config.badge}`}>
                        {percentage}%
                      </span>
                    </div>

                    {/* Amount */}
                    <p className={`text-xl font-bold mb-2 ${config.text}`}>
                      {formatCurrency(amount as number)}
                    </p>

                    {/* Breakdown */}
                    <div className="space-y-1.5 text-xs">
                      {hasOpeningBalance ? (
                        <>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Apertura</span>
                            <span className="font-medium">{formatCurrency(currentRecord.openingBalance)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Ventas</span>
                            <span className="font-medium">{formatCurrency(salesAmount)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Egresos</span>
                            <span className="font-medium text-red-600">-{formatCurrency(recordedCashOutgoings)}</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Ventas</span>
                          <span className="font-medium">{formatCurrency(salesAmount)}</span>
                        </div>
                      )}
                    </div>

                    {/* Count badge */}
                    {count > 0 && (
                      <div className="mt-3 pt-2 border-t border-current/10">
                        <span className="text-xs text-muted-foreground">
                          {count} venta{count !== 1 ? "s" : ""}
                        </span>
                      </div>
                    )}

                    {/* Progress bar */}
                    {(amount as number) > 0 && (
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

        <Separator />

        {/* Estadísticas de Ventas */}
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
                {salesData.filter(s => s.status === "cancelada").length} cancelada{salesData.filter(s => s.status === "cancelada").length !== 1 ? "s" : ""}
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

        {/* Lista de Ventas */}
        <div className="mb-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Receipt className="h-4 w-4" /> Detalle de Ventas (
            {salesData.length})
          </h3>
          {salesData.length > 0 ? (
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-2 font-semibold">#</th>
                      <th className="text-left p-2 font-semibold">Fecha y Hora</th>
                      <th className="text-left p-2 font-semibold">Cliente</th>
                      <th className="text-right p-2 font-semibold">Total</th>
                      <th className="text-left p-2 font-semibold">Pago</th>
                      <th className="text-left p-2 font-semibold">Vendedor</th>
                      <th className="text-center p-2 font-semibold">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesData.map((sale, index) => (
                      <tr key={sale.id} className={`border-t hover:bg-muted/30 ${sale.status === "cancelada" ? "opacity-60 bg-red-50/50 dark:bg-red-950/20" : ""}`}>
                        <td className="p-2">{index + 1}</td>
                        <td className="p-2">
                          {sale.date
                            ? format(parseDate(sale.date), "dd/MM/yyyy HH:mm", {
                                locale: es,
                              })
                            : "-"}
                        </td>
                        <td className="p-2">{sale.clientName || "Cliente"}</td>
                        <td className={`p-2 text-right font-semibold ${sale.status === "cancelada" ? "line-through text-red-600" : ""}`}>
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
                            {Array.isArray(sale.payments) && sale.payments.length > 1
                              ? sale.payments
                                  .map((p) => `${p.method} ${formatCurrency(p.amount)}`)
                                  .join(" + ")
                              : sale.paymentMethod || "efectivo"}
                          </span>
                        </td>
                        <td className="p-2">{sale.sellerName || "N/A"}</td>
                        <td className="p-2 text-center">
                          {sale.status === "cancelada" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full text-xs font-medium">
                              <XCircle className="h-3 w-3" />
                              Cancelada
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

        {/* Ubicación del Dinero */}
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
                    {currentRecord?.metadata?.paymentMethods?.efectivo?.count || 0} venta(s)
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
                    {currentRecord?.metadata?.paymentMethods
                      ?.transferencia?.count || 0}{" "}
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
                    {currentRecord?.metadata?.paymentMethods?.tarjeta
                      ?.count || 0}{" "}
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
                  <p className="text-sm font-medium text-orange-700">
                    QR/Móvil
                  </p>
                  <p className="text-xs text-orange-600/70">
                    {currentRecord?.metadata?.paymentMethods?.qr
                      ?.count || 0}{" "}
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

        {currentRecord.notes && (
          <>
            <Separator />
            <div className="bg-muted/30 p-3 rounded-md border">
              <div className="flex items-center text-muted-foreground text-xs uppercase font-semibold mb-1">
                <FileText className="mr-1 h-3 w-3" /> Notas
              </div>
              <p className="text-sm">{currentRecord.notes}</p>
            </div>
          </>
        )}
      </div>
    </ModalLayout>
  );
}
