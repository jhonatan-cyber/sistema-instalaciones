"use client";

import { useState, useEffect } from "react";
import { toLocalDateStr } from "@/lib/format-utils";
import {
  getHiddenPaymentPercentage,
  toggleHiddenMethod,
} from "@/lib/payment-method-state";
import { apiFetchJson } from "@/lib/api-config";
import { ReportFilters } from "@/components/reports/report-filters";
import { ReportSkeleton } from "@/components/reports/report-skeleton";
import { SalesReportList } from "@/components/reports/sales-report-list";
import { SalesReportKpis } from "@/components/reports/sales-report-kpis";
import {
  SalesByHourChart,
  SalesTrendChart,
  TopProductsChart,
} from "@/components/reports/sales-report-trend-charts";
import { useToast } from "@/hooks/use-toast";
import { exportSalesReportPDF } from "@/lib/export-sales-report-pdf";
import { exportSalesReportExcel } from "@/lib/export-sales-report-excel";
import {
  ReportSaleDetailDialog,
  type ReportSaleRow,
} from "@/components/reports/report-sale-detail-dialog";
import { SalesReportPaymentChart } from "@/components/reports/sales-report-payment-chart";
import { SalesReportBranchChart } from "@/components/reports/sales-report-branch-chart";

interface Branch {
  id: string;
  name: string;
}

interface SalesReportTabProps {
  branches: Branch[];
  isLoading: boolean;
}

const SALES_PER_PAGE = 10;

interface SalesData {
  totalSales: number;
  totalOrders: number;
  averageTicket: number;
  totalCustomers: number;
  totalItems: number;
  cancelledSales: number;
  totalInvestment: number;
  totalProfit: number;
  profitMargin: number;
  salesByDay: { date: string; total: number; orders: number }[];
  topProducts: {
    name: string;
    quantity: number;
    total: number;
    investment: number;
    profit: number;
  }[];
  salesByBranch: { branch: string; total: number; count?: number }[];
  salesByPaymentMethod: {
    method: string;
    total: number;
    count: number;
    percentage: number;
  }[];
  salesByHour: { hour: string; total: number; orders: number }[];
  salesList: {
    id: string;
    date: string;
    client: string;
    seller: string;
    branch: string;
    paymentMethod: string;
    payments?: { method: string; amount: number }[] | null;
    products: string;
    subtotal: number;
    discount: number;
    total: number;
    investment: number;
    profit: number;
  }[];
  comparison?: {
    totalSales: number;
    totalOrders: number;
    averageTicket: number;
    totalCustomers: number;
  };
}

export function SalesReportTab({ branches }: SalesReportTabProps) {
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(1);
    return toLocalDateStr(date);
  });
  const [endDate, setEndDate] = useState(() => toLocalDateStr());
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [comparisonEnabled, setComparisonEnabled] = useState(false);
  const [salesData, setSalesData] = useState<SalesData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hiddenPaymentMethods, setHiddenPaymentMethods] = useState<Set<string>>(
    () => new Set(),
  );

  const [focusedBranch, setFocusedBranch] = useState<string | null>(null);

  const [detailSale, setDetailSale] = useState<ReportSaleRow | null>(null);
  const [salesPage, setSalesPage] = useState(1);
  const { toast } = useToast();

  const [compareStartDate, setCompareStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return toLocalDateStr(new Date(d.getFullYear(), d.getMonth(), 1));
  });
  const [compareEndDate, setCompareEndDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return toLocalDateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  });

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchSalesData();
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [
    startDate,
    endDate,
    selectedBranch,
    comparisonEnabled,
    compareStartDate,
    compareEndDate,
  ]);

  async function fetchSalesData() {
    try {
      setIsLoading(true);
      setSalesPage(1);
      setHiddenPaymentMethods(new Set());
      setFocusedBranch(null);
      const params = new URLSearchParams();
      params.append("startDate", startDate);
      params.append("endDate", endDate);
      if (selectedBranch !== "all") params.append("branchId", selectedBranch);
      if (comparisonEnabled) {
        params.append("compare", "true");
        params.append("compareStartDate", compareStartDate);
        params.append("compareEndDate", compareEndDate);
      }

      const data = await apiFetchJson<SalesData>(
        `/api/reports/sales?${params.toString()}`,
      );
      setSalesData(data);
    } catch {
      toast({
        title: "Error al cargar datos",
        description: "No se pudieron cargar los datos del reporte",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  const handleExport = () => {
    if (!salesData) return;

    try {
      const branchName =
        selectedBranch === "all"
          ? "Todas las sucursales"
          : branches.find((b) => b.id === selectedBranch)?.name ||
            "Desconocida";

      exportSalesReportPDF(salesData, {
        startDate,
        endDate,
        branchName,
      });

      toast({
        title: "PDF exportado",
        description: "El PDF se ha descargado correctamente",
      });
    } catch {
      toast({
        title: "Error al exportar",
        description: "No se pudo generar el PDF",
        variant: "destructive",
      });
    }
  };

  const handleExportExcel = async () => {
    if (!salesData) return;
    try {
      const branchName =
        selectedBranch === "all"
          ? "Todas las sucursales"
          : branches.find((b) => b.id === selectedBranch)?.name ||
            "Desconocida";
      await exportSalesReportExcel(salesData, {
        startDate,
        endDate,
        branchName,
      });
      toast({
        title: "Excel exportado",
        description: "El archivo Excel se ha descargado correctamente",
      });
    } catch {
      toast({
        title: "Error al exportar",
        description: "No se pudo generar el archivo Excel",
        variant: "destructive",
      });
    }
  };

  const calculateTrend = (current: number, previous?: number) => {
    if (!previous || !comparisonEnabled) return undefined;
    const change = ((current - previous) / previous) * 100;
    return {
      value: change,
      isPositive: change >= 0,
      comparison: "vs período anterior",
    };
  };

  function toggleFocusedBranch(entry: unknown) {
    const item = (entry as { payload?: unknown })?.payload ?? entry;
    const branch = (item as { branch?: string })?.branch;
    if (!branch) return;
    setFocusedBranch((prev) => (prev === branch ? null : branch));
  }

  function handleBranchBarClick(entry: unknown) {
    const item = (entry as { payload?: unknown })?.payload ?? entry;
    const branch = (item as { branch?: string })?.branch;
    if (!branch) return;
    const firstSale = (salesData?.salesList || []).find(
      (s) => s.branch === branch,
    );
    if (firstSale) {
      setDetailSale(firstSale);
    } else {
      toggleFocusedBranch(entry);
    }
  }

  const globalBranchName =
    selectedBranch !== "all"
      ? branches.find((b) => b.id === selectedBranch)?.name || "Desconocida"
      : null;

  const branchChartData =
    selectedBranch === "all"
      ? salesData?.salesByBranch || []
      : [
          {
            branch: globalBranchName || "Desconocida",
            total: salesData?.totalSales || 0,
            count: salesData?.totalOrders || 0,
          },
        ];

  const paymentMethods = salesData?.salesByPaymentMethod || [];
  const totalPaymentMethodAmount = paymentMethods.reduce(
    (sum, item) => sum + item.total,
    0,
  );
  const hiddenPaymentPercentage = getHiddenPaymentPercentage(
    paymentMethods,
    hiddenPaymentMethods,
    totalPaymentMethodAmount,
  );

  const reportSales = salesData?.salesList || [];
  const totalSalesPages = Math.max(
    1,
    Math.ceil(reportSales.length / SALES_PER_PAGE),
  );
  const salesPageStart = (salesPage - 1) * SALES_PER_PAGE;
  const paginatedReportSales = reportSales.slice(
    salesPageStart,
    salesPageStart + SALES_PER_PAGE,
  );

  if (isLoading && !salesData) {
    return <ReportSkeleton />;
  }

  return (
    <div className="space-y-6">
      <ReportFilters
        viewKey="sales"
        startDate={startDate}
        endDate={endDate}
        selectedBranch={selectedBranch}
        branches={branches}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onBranchChange={setSelectedBranch}
        onExport={handleExport}
        onExportExcel={handleExportExcel}
        onRefresh={fetchSalesData}
        showComparison
        comparisonEnabled={comparisonEnabled}
        onComparisonToggle={() => setComparisonEnabled(!comparisonEnabled)}
        compareStartDate={compareStartDate}
        compareEndDate={compareEndDate}
        onCompareStartDateChange={setCompareStartDate}
        onCompareEndDateChange={setCompareEndDate}
        isLoading={isLoading}
      />

      <SalesReportKpis
        totalSales={salesData?.totalSales || 0}
        totalOrders={salesData?.totalOrders || 0}
        averageTicket={salesData?.averageTicket || 0}
        totalCustomers={salesData?.totalCustomers || 0}
        totalItems={salesData?.totalItems || 0}
        cancelledSales={salesData?.cancelledSales || 0}
        totalSalesTrend={calculateTrend(
          salesData?.totalSales || 0,
          salesData?.comparison?.totalSales,
        )}
        totalOrdersTrend={calculateTrend(
          salesData?.totalOrders || 0,
          salesData?.comparison?.totalOrders,
        )}
        averageTicketTrend={calculateTrend(
          salesData?.averageTicket || 0,
          salesData?.comparison?.averageTicket,
        )}
        totalCustomersTrend={calculateTrend(
          salesData?.totalCustomers || 0,
          salesData?.comparison?.totalCustomers,
        )}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <SalesTrendChart data={salesData?.salesByDay || []} />

        <TopProductsChart data={salesData?.topProducts || []} />

        <SalesReportPaymentChart
          methods={paymentMethods}
          hiddenMethods={hiddenPaymentMethods}
          hiddenPercentage={hiddenPaymentPercentage}
          onToggleMethod={(method) =>
            setHiddenPaymentMethods((previous) =>
              toggleHiddenMethod(previous, method),
            )
          }
          onShowAllMethods={() => setHiddenPaymentMethods(new Set())}
        />

        <SalesByHourChart data={salesData?.salesByHour || []} />
      </div>

      {salesData && branchChartData.length > 0 && salesData.totalSales > 0 && (
        <SalesReportBranchChart
          data={branchChartData}
          totalSales={salesData.totalSales}
          description={
            selectedBranch === "all"
              ? "Comparación de rendimiento entre sucursales"
              : `Rendimiento de ${globalBranchName || "la sucursal"}`
          }
          focusedBranch={focusedBranch}
          globalBranchName={globalBranchName}
          detailSaleBranch={detailSale?.branch ?? null}
          onToggleFocusedBranch={toggleFocusedBranch}
          onBranchBarClick={handleBranchBarClick}
          onClearFocusedBranch={() => setFocusedBranch(null)}
        />
      )}

      {salesData?.salesList && salesData.salesList.length > 0 && (
        <SalesReportList
          sales={paginatedReportSales}
          totalCount={reportSales.length}
          pageStart={salesPageStart}
          page={salesPage}
          totalPages={totalSalesPages}
          salesPerPage={SALES_PER_PAGE}
          onPageChange={setSalesPage}
          onSelectSale={setDetailSale}
        />
      )}

      <ReportSaleDetailDialog
        open={detailSale !== null}
        onOpenChange={(open) => {
          if (!open) setDetailSale(null);
        }}
        sale={detailSale}
        branchSales={
          detailSale
            ? (salesData?.salesList || []).filter(
                (s) => s.branch === detailSale.branch,
              )
            : []
        }
        onNavigate={setDetailSale}
      />
    </div>
  );
}
