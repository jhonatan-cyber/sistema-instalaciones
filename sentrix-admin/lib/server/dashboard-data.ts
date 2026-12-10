import { prisma } from "@/lib/prisma"
import { logger } from "@/lib/server/logger"
import { getDashboardStatsWithPrisma } from "@/modules/reports/interface/api/get-dashboard-stats"
import { getDashboardChartsWithPrisma } from "@/modules/reports/interface/api/get-dashboard-charts"
import { listBranches } from "@/modules/branches/interface/api/branches"
import type {
  DashboardBranch,
  DashboardChartsData,
  DashboardStatsData,
} from "@/hooks/use-dashboard-data"

export type DashboardInitialData = {
  stats: DashboardStatsData | null
  charts: DashboardChartsData | null
  branches: DashboardBranch[]
}

/**
 * Datos con los que se renderiza el dashboard en servidor. Cada consulta es
 * independiente: si una falla se devuelve `null` y el componente cliente la
 * vuelve a pedir como hasta ahora, sin romper el render.
 */
export async function getDashboardInitialData(): Promise<DashboardInitialData> {
  const [stats, charts, branches] = await Promise.all([
    getDashboardStatsWithPrisma(prisma).catch((error) => {
      logger.error("dashboard stats (server):", error)
      return null
    }),
    getDashboardChartsWithPrisma(prisma, { period: "7days" }).catch((error) => {
      logger.error("dashboard charts (server):", error)
      return null
    }),
    listBranches({})
      .then((result) => result.data)
      .catch((error) => {
        logger.error("dashboard branches (server):", error)
        return []
      }),
  ])

  // El presenter serializa ventas/productos con menos campos que los tipos
  // del hook (que declaran `Sale`/`Product` completos). La API ya devolvía esa
  // forma reducida al cliente, así que se mantiene el mismo contrato.
  return {
    stats: stats as unknown as DashboardStatsData | null,
    charts: charts as unknown as DashboardChartsData | null,
    branches,
  }
}
