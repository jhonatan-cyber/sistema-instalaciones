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



const DASHBOARD_REFRESH_INTERVAL = 60_000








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
