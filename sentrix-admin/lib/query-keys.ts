import type { QueryClient } from "@tanstack/react-query"





export const dashboardQueryKeys = {
  stats: ["dashboard", "stats"] as const,
  charts: (period: string) => ["dashboard", "charts", period] as const,
  branches: ["branches"] as const,
  financial: (params: string) => ["dashboard", "financial", params] as const,



  adaptive: ["adaptive-dashboard"] as const,
}







export function invalidateDashboardQueries(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.stats }),
    queryClient.invalidateQueries({ queryKey: ["dashboard", "charts"] }),
    queryClient.invalidateQueries({ queryKey: ["dashboard", "financial"] }),
    queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.adaptive }),
  ])
}
