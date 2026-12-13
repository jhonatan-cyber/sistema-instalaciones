"use client";

import { ModalLayout } from "@/components/ui/modal-layout";
import type { CashRecord } from "@/lib/types";
import { CashRecordActivitySections } from "@/components/cash/cash-record-details-activity-sections";
import { CashRecordAmountsSummary } from "@/components/cash/cash-record-amounts-summary";
import { CashRecordPaymentMethodBreakdown } from "@/components/cash/cash-record-payment-method-breakdown";
import { CashRecordSalesSections } from "@/components/cash/cash-record-details-sales-sections";
import { parseCashRecordDate } from "@/components/cash/cash-record-details-utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Separator } from "@/components/ui/separator";
import { Calendar, User, FileText, Building2, Eye } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useToast } from "../../hooks/use-toast";
import { useCashRecordDetails } from "@/hooks/use-cash-record-details";
import { allocateSalePayments } from "@/modules/cash/domain/cash-income";
import { calculateCashOnHand } from "@/modules/cash/domain/cash-ledger";

interface CashRecordDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: CashRecord | null;
  onRecordUpdate?: (updatedRecord: CashRecord) => void;
}

export function CashRecordDetailsDialog({
  open,
  onOpenChange,
  record,
}: CashRecordDetailsDialogProps) {
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<CashRecord | null>(record);
  const { toast } = useToast();
  const {
    sales: salesData,
    expenses: expensesData,
    purchases: purchasesData,
    downloadReport: downloadCashReport,
  } = useCashRecordDetails(currentRecord, open);

  useEffect(() => {
    if (record && open) {
      setCurrentRecord(record);
    }
  }, [record, open]);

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

  const cashOnHand =
    currentRecord?.status === "closed"
      ? Number(currentRecord.closingBalance || 0)
      : calculatedCashOnHand;
  const availablePaymentMethods = useMemo(
    () => ({ ...paymentMethods, efectivo: cashOnHand }),
    [paymentMethods, cashOnHand],
  );
  const totalAvailableByMethod = useMemo(
    () =>
      Object.values(availablePaymentMethods).reduce(
        (sum, amount) => sum + amount,
        0,
      ),
    [availablePaymentMethods],
  );

  const uniqueClients = useMemo(() => {
    return new Set(
      salesData
        .filter((sale) => sale.status === "completada")
        .map((sale) => sale.clientId),
    ).size;
  }, [salesData]);

  const uniqueSellers = useMemo(() => {
    return new Set(
      salesData
        .filter((sale) => sale.status === "completada")
        .map((sale) => sale.sellerUserId),
    ).size;
  }, [salesData]);

  const montoCompletado = totalSales;

  const montoAnulado = useMemo(() => {
    const cancelledSalesTotal = salesData
      .filter((sale) => sale.status === "cancelada")
      .reduce((sum, sale) => sum + sale.total, 0);

    const refunds =
      (
        currentRecord?.metadata as
          { refunds?: Array<{ amount?: number }> } | null | undefined
      )?.refunds || [];
    const refundsTotal = refunds.reduce(
      (sum, refund) => sum + (refund.amount || 0),
      0,
    );

    return cancelledSalesTotal + refundsTotal;
  }, [salesData, currentRecord]);

  const totalExpenses = useMemo(() => {
    return expensesData.reduce((sum, expense) => sum + expense.amount, 0);
  }, [expensesData]);

  const totalPurchases = useMemo(() => {
    return purchasesData.reduce((sum, purchase) => sum + purchase.total, 0);
  }, [purchasesData]);

  const totalEgresos = useMemo(() => {
    return totalExpenses + totalPurchases + montoAnulado;
  }, [totalExpenses, totalPurchases, montoAnulado]);

  const saldoNetoFinal = totalAvailableByMethod;

  async function downloadReport() {
    if (!currentRecord) return;

    try {
      setDownloadingReport(true);
      const blob = await downloadCashReport();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `reporte-caja-${format(parseCashRecordDate(currentRecord.date), "yyyy-MM-dd", { locale: es })}.pdf`;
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
      description={`Sucursal: ${currentRecord.branchName || "Sin sucursal"} • Fecha: ${format(parseCashRecordDate(currentRecord.date), "dd/MM/yyyy", { locale: es })}`}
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
              {format(parseCashRecordDate(currentRecord.date), "dd/MM/yy", {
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

        <CashRecordActivitySections
          currentRecord={currentRecord}
          salesData={salesData}
          completedSales={completedSales}
          expensesData={expensesData}
          purchasesData={purchasesData}
          totalSales={totalSales}
          totalEgresos={totalEgresos}
        />

        <CashRecordAmountsSummary
          totalIncome={montoCompletado}
          totalExpenses={totalExpenses}
          totalPurchases={totalPurchases}
          cancelledAmount={montoAnulado}
          finalBalance={saldoNetoFinal}
        />

        <Separator />

        <CashRecordPaymentMethodBreakdown
          currentRecord={currentRecord}
          totalSales={totalSales}
          availablePaymentMethods={availablePaymentMethods}
          totalAvailableByMethod={totalAvailableByMethod}
          cashSales={cashSales}
          recordedCashOutgoings={recordedCashOutgoings}
        />

        <Separator />

        <CashRecordSalesSections
          salesData={salesData}
          totalSales={totalSales}
          uniqueClients={uniqueClients}
          uniqueSellers={uniqueSellers}
          currentRecord={currentRecord}
          paymentMethods={paymentMethods}
          cashOnHand={cashOnHand}
        />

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
