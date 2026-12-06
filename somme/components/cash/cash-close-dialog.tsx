"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency, parseLocalDate } from "@/lib/format-utils";
import { ModalLayout } from "@/components/ui/modal-layout";
import type { CashRecord } from "@/lib/types";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Separator } from "@/components/ui/separator";
import {
  Wallet,
  Calculator,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  DollarSign,
  Receipt,
  User,
  Calendar,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useCashRecordDetails } from "@/hooks/use-cash-record-details";

interface CashCloseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: CashRecord | null;
  onSuccess: () => void;
}

export function CashCloseDialog({
  open,
  onOpenChange,
  record,
  onSuccess,
}: CashCloseDialogProps) {
  const [finalCashCount, setFinalCashCount] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [discrepancies, setDiscrepancies] = useState<
    Array<{ type: string; amount: number; description: string }>
  >([]);
  const { toast } = useToast();
  const { reconciliation, closeCashRecord, isClosing } = useCashRecordDetails(
    record,
    open,
    parseFloat(finalCashCount) || 0,
  );

  useEffect(() => {
    if (record && open) {
      setFinalCashCount("");
      setNotes(record.notes || "");
      setDiscrepancies([]);
    }
  }, [record, open]);

  async function handleCloseCash() {
    if (!record || !reconciliation) return;

    try {
      await closeCashRecord({
        finalCashCount: parseFloat(finalCashCount),
        notes: notes || undefined,
        discrepancies,
      });

      toast({
        title: "Caja cerrada exitosamente",
        description: `Se ha cerrado la caja con ${formatCurrency(reconciliation.finalCashCount)}`,
      });

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Error al cerrar la caja",
        description: (error as Error).message || "No se pudo completar el cierre de caja",
        variant: "destructive",
      });
    }
  }

  if (!record || !reconciliation) return null;

  const hasCashCount = finalCashCount !== "" && parseFloat(finalCashCount) > 0;
  const hasDiscrepancy = hasCashCount && reconciliation.hasCashDiscrepancy;

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Cierre de Caja"
      description={`${format(parseLocalDate(record.date), "dd 'de' MMMM 'de' yyyy", {
        locale: es,
      })} • ${record.branchName || "Sin sucursal"}`}
      icon={<Calculator className="h-5 w-5" />}
      maxWidth="4xl"
      headerColor="primary"
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          disabled: isClosing,
          className: "rounded-full px-8",
        },
        {
          label: isClosing ? "Cerrando..." : "Cerrar Caja",
          onClick: handleCloseCash,
          disabled:
            isClosing || !finalCashCount || parseFloat(finalCashCount) < 0,
          loading: isClosing,
          className: "rounded-full px-8 bg-primary hover:bg-primary/90",
        },
      ]}
    >
      <div className="space-y-6">
        {/* Información de la Caja */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="space-y-1">
            <div className="flex items-center text-muted-foreground text-[10px] sm:text-xs uppercase font-semibold">
              <Calendar className="mr-1 h-3 w-3 shrink-0" /> Fecha
            </div>
            <p className="font-medium text-xs sm:text-base">
            {format(parseLocalDate(record.date), "dd/MM/yy", { locale: es })}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center text-muted-foreground text-[10px] sm:text-xs uppercase font-semibold">
              <User className="mr-1 h-3 w-3 shrink-0" /> Apertura
            </div>
            <p
              className="font-medium text-xs sm:text-base truncate"
              title={
                record.user
                  ? `${record.user.firstName} ${record.user.lastName}`
                  : record.userName || "N/A"
              }
            >
              {record.user
                ? `${record.user.firstName.split(" ")[0]} ${record.user.lastName.split(" ")[0]}`
                : record.userName?.split(" ")[0] || "Desc."}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center text-muted-foreground text-[10px] sm:text-xs uppercase font-semibold">
              <Wallet className="mr-1 h-3 w-3 shrink-0" />{" "}
              <span className="hidden sm:inline">Saldo </span>Ini.
            </div>
            <p className="font-medium text-xs sm:text-base">
              {formatCurrency(record.openingBalance)}
            </p>
          </div>
        </div>

        <Separator />

        {/* Resumen de Ventas */}
        <div>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Receipt className="h-4 w-4" /> Resumen del Día
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 bg-muted/30 rounded-lg border">
              <div className="flex items-center text-muted-foreground text-xs uppercase font-semibold mb-1">
                <Receipt className="mr-1 h-3 w-3" /> Ventas
              </div>
              <p className="font-semibold text-sm sm:text-base">
                {reconciliation.salesCount}
              </p>
            </div>
            <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
              <div className="flex items-center text-orange-700 text-xs uppercase font-semibold mb-1">
                <AlertTriangle className="mr-1 h-3 w-3" /> Anuladas
              </div>
              <p className="font-semibold text-sm sm:text-base text-orange-600">
                {reconciliation.cancelledCount}
              </p>
            </div>
            <div className="p-3 bg-red-50 rounded-lg border border-red-200">
              <div className="flex items-center text-red-700 text-xs uppercase font-semibold mb-1">
                <Receipt className="mr-1 h-3 w-3" /> Gastos
              </div>
              <p className="font-semibold text-sm sm:text-base text-red-600">
                {reconciliation.expensesCount}
              </p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center text-blue-700 text-xs uppercase font-semibold mb-1">
                <Receipt className="mr-1 h-3 w-3" /> Compras
              </div>
              <p className="font-semibold text-sm sm:text-base text-blue-600">
                {reconciliation.purchasesCount}
              </p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Ingresos por Método de Pago */}
        <div>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4" /> Ingresos por Método de Pago
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            Desglose de pagos por método (ventas con pago dividido se reparten por método)
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              {
                method: "efectivo",
                label: "Efectivo",
                icon: <DollarSign className="mr-1 h-3 w-3" />,
                text: "text-green-700",
                bg: "bg-green-50 border-green-200",
              },
              {
                method: "qr",
                label: "QR",
                icon: <TrendingUp className="mr-1 h-3 w-3" />,
                text: "text-blue-700",
                bg: "bg-blue-50 border-blue-200",
              },
              {
                method: "tarjeta",
                label: "Tarjeta",
                icon: <TrendingUp className="mr-1 h-3 w-3" />,
                text: "text-purple-700",
                bg: "bg-purple-50 border-purple-200",
              },
              {
                method: "transferencia",
                label: "Transfer.",
                icon: <TrendingUp className="mr-1 h-3 w-3" />,
                text: "text-orange-700",
                bg: "bg-orange-50 border-orange-200",
              },
            ].map(({ method, label, icon, text, bg }) => (
              <div key={method} className={`p-3 rounded-lg border ${bg}`}>
                <div
                  className={`flex items-center ${text} text-xs uppercase font-semibold mb-1`}
                >
                  {icon} {label}
                </div>
                <p className={`font-semibold text-sm sm:text-base ${text}`}>
                  {formatCurrency(reconciliation.paymentTotals[method] || 0)}
                </p>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                  {reconciliation.paymentCounts[method] || 0} venta(s)
                </p>
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Egresos */}
        <div>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Receipt className="h-4 w-4" /> Egresos de Efectivo
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 bg-red-50 rounded-lg border border-red-200">
              <div className="flex items-center text-red-700 text-xs uppercase font-semibold mb-1">
                <Receipt className="mr-1 h-3 w-3" /> Gastos
              </div>
              <p className="font-semibold text-sm sm:text-base text-red-600">
                {formatCurrency(reconciliation.totalExpenses)}
              </p>
            </div>
            <div className="p-3 bg-red-50 rounded-lg border border-red-200">
              <div className="flex items-center text-red-700 text-xs uppercase font-semibold mb-1">
                <Receipt className="mr-1 h-3 w-3" /> Compras
              </div>
              <p className="font-semibold text-sm sm:text-base text-red-600">
                {formatCurrency(reconciliation.totalPurchases)}
              </p>
            </div>
            <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
              <div className="flex items-center text-orange-700 text-xs uppercase font-semibold mb-1">
                <AlertTriangle className="mr-1 h-3 w-3" /> Devoluciones
              </div>
              <p className="font-semibold text-sm sm:text-base text-orange-600">
                {formatCurrency(reconciliation.totalCancelled)}
              </p>
            </div>
            <div className="p-3 bg-red-50 rounded-lg border border-red-200">
              <div className="flex items-center text-red-700 text-xs uppercase font-semibold mb-1">
                <Receipt className="mr-1 h-3 w-3" /> Total Egresos
              </div>
              <p className="font-semibold text-sm sm:text-base text-red-600">
                {formatCurrency(reconciliation.totalOutgoing)}
              </p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Conciliación */}
        <div>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Calculator className="h-4 w-4" /> Conciliación de Caja
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 bg-muted/30 rounded-lg border">
              <div className="flex items-center text-muted-foreground text-xs uppercase font-semibold mb-1">
                <Wallet className="mr-1 h-3 w-3" /> Saldo Inicial
              </div>
              <p className="font-semibold text-sm sm:text-base">
                {formatCurrency(record.openingBalance)}
              </p>
            </div>
            <div className="p-3 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center text-green-700 text-xs uppercase font-semibold mb-1">
                <TrendingUp className="mr-1 h-3 w-3" /> Total Ingresos
              </div>
              <p className="font-semibold text-sm sm:text-base text-green-600">
                {formatCurrency(reconciliation.totalIncome)}
              </p>
            </div>
            <div className="p-3 bg-red-50 rounded-lg border border-red-200">
              <div className="flex items-center text-red-700 text-xs uppercase font-semibold mb-1">
                <Receipt className="mr-1 h-3 w-3" /> Total Egresos
              </div>
              <p className="font-semibold text-sm sm:text-base text-red-600">
                {formatCurrency(reconciliation.totalOutgoing)}
              </p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center text-blue-700 text-xs uppercase font-semibold mb-1">
                <Calculator className="mr-1 h-3 w-3" /> Efectivo Esperado
              </div>
              <p className="font-semibold text-sm sm:text-base text-blue-600">
                {formatCurrency(reconciliation.expectedCash)}
              </p>
            </div>
            <div
              className={`p-3 rounded-lg border col-span-2 md:col-span-4 ${
                !hasCashCount 
                  ? "bg-blue-50 border-blue-200" 
                  : hasDiscrepancy 
                    ? "bg-orange-50 border-orange-200" 
                    : "bg-green-50 border-green-200"
              }`}
            >
              {!hasCashCount ? (
                <div className="flex items-center justify-center py-2">
                  <div className="flex items-center text-blue-700 text-sm font-semibold">
                    <Calculator className="mr-2 h-4 w-4" />
                    Ingresa el valor contado físicamente para calcular la discrepancia
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex items-center text-xs uppercase font-semibold ${hasDiscrepancy ? "text-orange-700" : "text-green-700"}`}
                    >
                      {hasDiscrepancy ? (
                        <AlertTriangle className="mr-1 h-4 w-4" />
                      ) : (
                        <CheckCircle className="mr-1 h-4 w-4" />
                      )}
                      {hasDiscrepancy ? "Discrepancia Detectada" : "Caja Cuadrada Perfectamente"}
                    </div>
                    <p
                      className={`font-bold text-lg ${hasDiscrepancy ? "text-orange-600" : "text-green-600"}`}
                    >
                      {formatCurrency(reconciliation.cashDiscrepancy)}
                    </p>
                  </div>
                  {hasDiscrepancy && (
                    <p className="text-xs text-orange-600 mt-2">
                      Diferencia entre efectivo esperado ({formatCurrency(reconciliation.expectedCash)}) 
                      y efectivo contado ({formatCurrency(reconciliation.finalCashCount)})
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <Separator />

        {/* Formulario de Cierre */}
        <div>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Calculator className="h-4 w-4" /> Conteo Físico
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="finalCashCount">Efectivo Contado *</Label>
              <Input
                id="finalCashCount"
                type="number"
                step="0.01"
                value={finalCashCount}
                onChange={(e) => setFinalCashCount(e.target.value)}
                placeholder="0.00"
                className="rounded-full"
                required
              />
              <p className="text-xs text-muted-foreground">
                Ingresa la cantidad exacta de efectivo que tienes en caja
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notas del Cierre</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observaciones sobre el cierre de caja..."
                rows={3}
              />
            </div>
          </div>
        </div>

        {/* Alerta de Discrepancia */}
        {hasDiscrepancy && (
          <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5 shrink-0" />
              <div className="flex-1">
                <h4 className="font-semibold text-orange-800 mb-2">
                  Discrepancia Detectada
                </h4>
                <p className="text-sm text-orange-700 mb-2">
                  Hay una diferencia de{" "}
                  {formatCurrency(reconciliation.absoluteCashDiscrepancy)}{" "}
                  entre el efectivo esperado y el efectivo contado.
                </p>
                <p className="text-sm text-orange-600">
                  <strong>Efectivo Esperado:</strong> {formatCurrency(reconciliation.expectedCash)}
                  {" | "}
                  <strong>Efectivo Contado:</strong> {formatCurrency(reconciliation.finalCashCount)}
                </p>
                <p className="text-sm text-orange-600 mt-2">
                  Por favor, verifica el conteo y registra el motivo de la
                  discrepancia en las notas antes de continuar.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModalLayout>
  );
}
