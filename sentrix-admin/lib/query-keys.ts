import type { QueryClient } from "@tanstack/react-query"

// Claves de React Query compartidas para el dashboard. Centralizarlas permite
// invalidar las consultas del dashboard desde otros módulos (p. ej. al crear
// una venta) sin depender de las claves literales de la página.

export const dashboardQueryKeys = {
  stats: ["dashboard", "stats"] as const,
  charts: (period: string) => ["dashboard", "charts", period] as const,
  branches: ["branches"] as const,
  financial: (params: string) => ["dashboard", "financial", params] as const,
  // La vista adaptativa arma la clave con los módulos en la URL
  // (["adaptive-dashboard", "sales%2Ccash"]); el prefijo invalida cualquier
  // combinación de módulos.
  adaptive: ["adaptive-dashboard"] as const,
}

/**
 * Invalida todas las consultas del dashboard (stats, charts, financial y la
 * vista adaptativa para no-admin) para que re-fetchen con datos frescos. Debe
 * llamarse tras mutaciones que cambian las métricas del dashboard
 * (crear/editar/cancelar/eliminar ventas, cierres de caja, gastos, etc.).
 */
export function invalidateDashboardQueries(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.stats }),
    queryClient.invalidateQueries({ queryKey: ["dashboard", "charts"] }),
    queryClient.invalidateQueries({ queryKey: ["dashboard", "financial"] }),
    queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.adaptive }),
  ])
}
