"use client"

import { useQuery } from "@tanstack/react-query"
import { apiFetchJson } from "@/lib/api-config"
import type { DashboardOperationalAlert } from "@/lib/types"

interface DashboardAlertsResponse {
  operationalAlerts: DashboardOperationalAlert[]
}

const ALERTS_REFRESH_INTERVAL = 120_000 // 2 minutes

export function useDashboardAlerts(enabled = true) {
  const query = useQuery({
    queryKey: ["dashboard-alerts"],
    queryFn: async () => {
      const data = await apiFetchJson<DashboardAlertsResponse>("/api/dashboard/stats")
      return data.operationalAlerts ?? []
    },
    enabled,
    refetchInterval: enabled ? ALERTS_REFRESH_INTERVAL : false,
    staleTime: 60_000,
  })

  return {
    alerts: query.data ?? [],
    isLoading: query.isLoading,
    isRefreshing: query.isFetching && !query.isLoading,
  }
}
