"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { DashboardStats } from "@/components/dashboard/dashboard-stats";
import { DashboardCharts } from "@/components/dashboard/dashboard-charts";
import { FinancialCard } from "@/components/dashboard/financial-card";
import { DashboardAlerts } from "@/components/dashboard/dashboard-alerts";
import { AdaptiveDashboard } from "@/components/dashboard/adaptive-dashboard";
import { PageHeader } from "@/components/common/page-header";
import { RefreshIndicator } from "@/components/common/refresh-indicator";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { toLocalDateStr } from "@/lib/format-utils";
import { FadeIn } from "@/components/common/page-transition";
import { usePermissions } from "@/hooks/use-permissions";
import {
  useDashboardStats,
  useDashboardCharts,
  useDashboardBranches,
  useDashboardFinancial,
} from "@/hooks/use-dashboard-data";

export default function Dashboard() {
  const { isAdmin, hasPermission } = usePermissions();
  const canViewDashboard = hasPermission("dashboard", "view");
  const isAdminUser = isAdmin();
  const shouldShowFullDashboard = isAdminUser && canViewDashboard;

  // Filtros de las tarjetas financieras (estado local del formulario)
  const [expensesStartDate, setExpensesStartDate] = useState(() => {
    const date = new Date();
    date.setDate(1); // Primer día del mes
    return toLocalDateStr(date);
  });
  const [expensesEndDate, setExpensesEndDate] = useState(
    () => toLocalDateStr(),
  );
  const [expensesBranch, setExpensesBranch] = useState("all");

  const [inventoryBranch, setInventoryBranch] = useState("all");

  const [salesBranch, setSalesBranch] = useState("all");
  const [salesStartDate, setSalesStartDate] = useState(() => {
    const date = new Date();
    date.setDate(1);
    return toLocalDateStr(date);
  });
  const [salesEndDate, setSalesEndDate] = useState(
    () => toLocalDateStr(),
  );

  const financialParams = useMemo(() => {
    const params = new URLSearchParams();
    params.append("expensesStart", expensesStartDate);
    params.append("expensesEnd", expensesEndDate);
    params.append("expensesBranch", expensesBranch);
    params.append("inventoryBranch", inventoryBranch);
    params.append("salesBranch", salesBranch);
    params.append("salesStart", salesStartDate);
    params.append("salesEnd", salesEndDate);
    return params.toString();
  }, [
    expensesStartDate,
    expensesEndDate,
    expensesBranch,
    inventoryBranch,
    salesBranch,
    salesStartDate,
    salesEndDate,
  ]);

  // React Query: caché compartida entre módulos, polling de 60s y datos frescos
  // al crear ventas (invalidateDashboardQueries). Los queries del dashboard
  // completo se deshabilitan para usuarios con dashboard adaptativo.
  const statsQuery = useDashboardStats(shouldShowFullDashboard);
  const chartsQuery = useDashboardCharts("7days", shouldShowFullDashboard);
  const branchesQuery = useDashboardBranches(shouldShowFullDashboard);
  const financialQuery = useDashboardFinancial(
    financialParams,
    shouldShowFullDashboard,
  );

  const dashboardData = statsQuery.data ?? null;
  const chartsData = chartsQuery.data ?? null;
  const branches = branchesQuery.data ?? [];
  const financialData = financialQuery.data ?? null;

  const isLoading =
    shouldShowFullDashboard &&
    (statsQuery.isLoading || chartsQuery.isLoading);
  const error =
    statsQuery.error?.message ||
    chartsQuery.error?.message ||
    branchesQuery.error?.message ||
    null;

  // Refresco manual: re-fetcha stats, charts, financial y sucursales en
  // paralelo mientras el spinner indica que hay una actualización en curso
  // (refetch en segundo plano, sin volver a mostrar los skeletons).
  const isRefreshing =
    statsQuery.isFetching ||
    chartsQuery.isFetching ||
    financialQuery.isFetching ||
    branchesQuery.isFetching;

  // Snapshot de los datos al hacer click: al terminar el refetch manual se
  // compara con los datos frescos para decidir el toast de confirmación.
  // Solo se llena desde el botón (nunca desde el polling de 60s).
  const manualRefreshRef = useRef<string | null>(null);

  const handleRefresh = () => {
    manualRefreshRef.current = JSON.stringify({
      stats: statsQuery.data,
      charts: chartsQuery.data,
      financial: financialQuery.data,
    });
    void statsQuery.refetch();
    void chartsQuery.refetch();
    void financialQuery.refetch();
    void branchesQuery.refetch();
  };

  // Indicador de última actualización: se refresca al terminar cualquier fetch
  // (carga inicial, polling de 60s o refetch manual).
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    if (
      shouldShowFullDashboard &&
      !isRefreshing &&
      !isLoading &&
      dashboardData &&
      chartsData
    ) {
      setLastUpdated(new Date());
    }
  }, [
    isRefreshing,
    isLoading,
    shouldShowFullDashboard,
    dashboardData,
    chartsData,
  ]);

  // Toast de confirmación del refetch manual: cuando el botón Actualizar
  // termina, compara el snapshot previo con los datos frescos y avisa si
  // hubo cambios (o si ya estaban al día). El polling de 60s no dispara
  // toasts porque el ref queda en null fuera del flujo del botón.
  useEffect(() => {
    if (
      !shouldShowFullDashboard ||
      isRefreshing ||
      isLoading ||
      !dashboardData ||
      !chartsData
    ) {
      return;
    }
    if (manualRefreshRef.current === null) {
      return;
    }
    const before = manualRefreshRef.current;
    manualRefreshRef.current = null;
    const after = JSON.stringify({
      stats: statsQuery.data,
      charts: chartsQuery.data,
      financial: financialQuery.data,
    });
    if (after !== before) {
      toast.success("Datos actualizados", {
        description: "El dashboard muestra la información más reciente.",
      });
    } else {
      toast.info("Sin cambios", {
        description: "Los datos ya estaban al día.",
      });
    }
  }, [
    isRefreshing,
    isLoading,
    shouldShowFullDashboard,
    dashboardData,
    chartsData,
    statsQuery.data,
    chartsQuery.data,
    financialQuery.data,
  ]);

  if (!canViewDashboard) {
    return (
      <div className="p-6">
        <PageHeader
          title="Dashboard"
          description="Panel de control y estadísticas"
        />
        <Alert variant="destructive" className="mt-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No tienes permisos para acceder al dashboard. Contacta al
            administrador para obtener los permisos necesarios.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <PageHeader
          title="Dashboard"
          description="Panel de control y estadísticas"
        />
        <Alert variant="destructive" className="mt-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4 md:space-y-6 px-4 sm:px-0">
        <PageHeader
          title="Dashboard"
          description="Panel de control y estadísticas"
        />
        <div className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 sm:h-32" />
          ))}
        </div>
        <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-64 sm:h-80" />
          ))}
        </div>
      </div>
    );
  }

  if (shouldShowFullDashboard && dashboardData && chartsData) {
    return (
      <div className="space-y-4 md:space-y-6 px-4 sm:px-0">
        <FadeIn delay={0.1} direction="left">
          <PageHeader
            title="Dashboard"
            description="Panel de control completo y estadísticas detalladas"
          >
            <RefreshIndicator
              isRefreshing={isRefreshing}
              onRefresh={handleRefresh}
              lastUpdated={lastUpdated}
            />
          </PageHeader>
        </FadeIn>
        {/* Stats Cards */}
        <FadeIn delay={0.2}>
          <DashboardStats
            todaySalesTotal={dashboardData.todaySalesTotal}
            todaySalesCount={dashboardData.todaySalesCount}
            salesByBranch={dashboardData.salesByBranch || []}
            totalProducts={dashboardData.totalProducts}
            lowStockCount={dashboardData.lowStockCount}
            pendingCommissionsTotal={dashboardData.pendingCommissionsTotal}
            pendingCommissionsCount={dashboardData.pendingCommissionsCount}
          />
        </FadeIn>

        {/* Charts */}
        <FadeIn delay={0.3}>
          <DashboardCharts
            salesByDay={chartsData.salesByDay}
            topProducts={chartsData.topProducts}
            salesByCategory={chartsData.salesByCategory}
            paymentMethods={chartsData.paymentMethods}
          />
        </FadeIn>

        {/* Financial Cards */}
        <FadeIn delay={0.4}>
          <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            <FinancialCard
              variant="expenses"
              totalExpenses={financialData?.expenses.total || 0}
              expensesCount={financialData?.expenses.count || 0}
              isLoading={!financialData}
              branches={branches}
              selectedBranch={expensesBranch}
              onBranchChange={setExpensesBranch}
              startDate={expensesStartDate}
              endDate={expensesEndDate}
              onStartDateChange={setExpensesStartDate}
              onEndDateChange={setExpensesEndDate}
            />
            <FinancialCard
              variant="inventory"
              totalProducts={financialData?.inventory.totalProducts || 0}
              totalInvestment={financialData?.inventory.totalInvestment || 0}
              isLoading={!financialData}
              branches={branches}
              selectedBranch={inventoryBranch}
              onBranchChange={setInventoryBranch}
            />
            <FinancialCard
              variant="sales"
              totalSales={financialData?.sales.totalSales || 0}
              salesInvestment={financialData?.sales.totalInvestment || 0}
              profit={financialData?.sales.profit || 0}
              profitPercentage={financialData?.sales.profitPercentage || 0}
              isLoading={!financialData}
              branches={branches}
              selectedBranch={salesBranch}
              onBranchChange={setSalesBranch}
              startDate={salesStartDate}
              endDate={salesEndDate}
              onStartDateChange={setSalesStartDate}
              onEndDateChange={setSalesEndDate}
            />
          </div>
        </FadeIn>

        {/* Recent Sales and Alerts - Solo en desktop */}
        <div className="hidden md:block">
          <FadeIn delay={0.5}>
            <DashboardAlerts
              recentSales={dashboardData.recentSales}
              lowStockProducts={dashboardData.lowStockProducts}
              operationalAlerts={dashboardData.operationalAlerts}
            />
          </FadeIn>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <FadeIn delay={0.1} direction="left">
        <PageHeader
          title="Dashboard"
          description="Panel de control personalizado según tus permisos"
        />
      </FadeIn>

      <AdaptiveDashboard />
    </div>
  );
}
