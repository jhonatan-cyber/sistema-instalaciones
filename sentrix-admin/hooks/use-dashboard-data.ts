"use client"

import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { apiFetchJson } from "@/lib/api-config"
import { dashboardQueryKeys } from "@/lib/query-keys"
import type { DashboardOperationalAlert, Product, Sale } from "@/lib/types"

export interface DashboardStatsData {
  todaySalesTotal: number
  todaySalesCount: number
  salesByBranch: { branch: string; total: number; count: number }[]
  totalProducts: number
  lowStockCount: number
  pendingCommissionsTotal: number
  pendingCommissionsCount: number
  recentSales: Sale[]
  lowStockProducts: Product[]
  operationalAlerts: DashboardOperationalAlert[]
}

export interface DashboardChartsData {
  salesByDay: { date: string; total: number }[]
  topProducts: { name: string; quantity: number; total: number }[]
  salesByCategory: { category: string; total: number }[]
  paymentMethods: { method: string; count: number }[]
}

export interface DashboardBranch {
  id: string
  name: string
}

export interface DashboardFinancialData {
  expenses: { total: number; count: number }
  inventory: { totalProducts: number; totalInvestment: number }
  sales: {
    totalSales: number
    totalInvestment: number
    profit: number
    profitPercentage: number
  }
}

// Polling de 60s: mantiene los KPIs del dashboard al día sin recargar la página
// ni depender solo de la invalidación al crear ventas.
const DASHBOARD_REFRESH_INTERVAL = 60_000

/**
 * `initialData` lo envía el Server Component del dashboard: evita el skeleton y
 * la petición inicial. Se marca como fresco durante el intervalo de polling
 * para que el primer refetch ocurra cuando toca, no al montar.
 */

/** KPIs del dashboard (stats del día, stock, comisiones, alertas). */
export function useDashboardStats(
  enabled: boolean,
  initialData?: DashboardStatsData,
) {
  return useQuery({
    queryKey: dashboardQueryKeys.stats,
    queryFn: async () => apiFetchJson<DashboardStatsData>("/api/dashboard/stats"),
    enabled,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: initialData ? DASHBOARD_REFRESH_INTERVAL : 0,
    refetchInterval: enabled ? DASHBOARD_REFRESH_INTERVAL : false,
  })
}

/** Datos de los gráficos (ventas por día, top productos, categorías, métodos). */
export function useDashboardCharts(
  period: string,
  enabled: boolean,
  initialData?: DashboardChartsData,
) {
  return useQuery({
    queryKey: dashboardQueryKeys.charts(period),
    queryFn: async () =>
      apiFetchJson<DashboardChartsData>(`/api/dashboard/charts?period=${period}`),
    enabled,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: initialData ? DASHBOARD_REFRESH_INTERVAL : 0,
    refetchInterval: enabled ? DASHBOARD_REFRESH_INTERVAL : false,
  })
}

/** Sucursales para los selectores de las tarjetas financieras. */
export function useDashboardBranches(
  enabled: boolean,
  initialData?: DashboardBranch[],
) {
  return useQuery({
    queryKey: dashboardQueryKeys.branches,
    queryFn: async () => {
      const data = await apiFetchJson<DashboardBranch[]>("/api/branches")
      return Array.isArray(data) ? data : []
    },
    enabled,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 1000 * 60 * 10,
  })
}

/**
 * Datos financieros (gastos, inventario, ventas) filtrados por fecha/sucursal.
 * Debounce de 300ms: evita un fetch por cada keystroke al cambiar los filtros.
 * El query solo se activa cuando el debounce se asienta (debounced === params),
 * así nunca se fetcha un estado intermedio del formulario.
 */
export function useDashboardFinancial(params: string, enabled: boolean) {
  const [debounced, setDebounced] = useState(params)

  useEffect(() => {
    const timeoutId = setTimeout(() => setDebounced(params), 300)
    return () => clearTimeout(timeoutId)
  }, [params])

  return useQuery({
    queryKey: dashboardQueryKeys.financial(debounced),
    queryFn: async () =>
      apiFetchJson<DashboardFinancialData>(`/api/dashboard/financial?${debounced}`),
    enabled: enabled && debounced === params,
  })
}
