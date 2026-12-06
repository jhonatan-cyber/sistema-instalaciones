"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePermissions } from "@/hooks/use-permissions";
import { apiFetchJson } from "@/lib/api-config";

export interface ModuleStats {
  sales?: {
    todayTotal: number;
    todayCount: number;
    monthTotal: number;
    monthCount: number;
    previousMonthTotal: number;
    previousMonthCount: number;
  };
  inventory?: {
    totalProducts: number;
    lowStockCount: number;
    totalValue: number;
    categories: number;
  };
  expenses?: {
    monthTotal: number;
    monthCount: number;
    todayTotal: number;
    categories: number;
    previousMonthTotal: number;
  };
  attendance?: {
    todayPresent: number;
    todayTotal: number;
    monthHours: number;
    activeEmployees: number;
  };
  commissions?: {
    pendingTotal: number;
    pendingCount: number;
    monthPaid: number;
    monthCount: number;
  };
  installations?: {
    pendingCount: number;
    todayScheduled: number;
    monthCompleted: number;
    avgDuration: number;
    myPendingCount?: number; // Para técnicos específicos
  };
  quotations?: {
    activeCount: number;
    expiringSoon: number;
    monthConverted: number;
    conversionRate: number;
  };
  cash?: {
    openBoxes: number;
    todayIncome: number;
    todayExpenses: number;
    balance: number;
  };
  clients?: {
    totalActive: number;
    newThisMonth: number;
    topSpenders: number;
    avgPurchase: number;
  };
  suppliers?: {
    totalActive: number;
    monthPurchases: number;
    pendingOrders: number;
    topSuppliers: number;
  };
  vehiculos?: {
    totalActive: number;
    withProducts: number;
    totalProducts: number;
    myVehicles?: number; // Para técnicos específicos
  };
}

// readonly string[] (no un literal union) para que los consumidores puedan
// pasar módulos personalizados en tests y el hook sea compatible con la API
// anterior, que devolvía string[].
const ALL_MODULES: readonly string[] = [
  "sales",
  "inventory",
  "expenses",
  "attendance",
  "commissions",
  "installations",
  "quotations",
  "cash",
  "clients",
  "suppliers",
  "vehiculos",
];

// Polling de 60s: la vista adaptativa se mantiene al día sin recargar la
// página, igual que los stats/charts del dashboard completo.
const ADAPTIVE_REFRESH_INTERVAL = 60_000;

export function useAdaptiveDashboard() {
  const { hasPermission } = usePermissions();

  const availableModules = useMemo(
    () => ALL_MODULES.filter((module) => hasPermission(module, "view")),
    [hasPermission],
  );

  const modulesKey = availableModules.join(",");
  const hasModules = modulesKey.length > 0;

  const query = useQuery({
    queryKey: ["adaptive-dashboard", modulesKey],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("modules", modulesKey);
      const data = await apiFetchJson<ModuleStats>(
        `/api/dashboard/adaptive?${params.toString()}`,
      );
      return data ?? {};
    },
    enabled: hasModules,
    refetchInterval: hasModules ? ADAPTIVE_REFRESH_INTERVAL : false,
  });

  return {
    dashboardData: query.data ?? {},
    isLoading: hasModules ? query.isLoading : false,
    // Fetch en curso (carga inicial, polling de 60s o refetch manual): permite
    // al consumidor mostrar un spinner en el botón de refrescar.
    isRefreshing: hasModules ? query.isFetching : false,
    error: query.error
      ? query.error instanceof Error
        ? query.error.message
        : "Error al cargar dashboard"
      : null,
    availableModules,
    // Envuelto como () => void para que sea asignable a onClick (un
    // MouseEventHandler) sin problemas de contravarianza con RefetchOptions.
    refreshStats: () => {
      void query.refetch();
    },
  };
}
