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




  return {
    stats: stats as unknown as DashboardStatsData | null,
    charts: charts as unknown as DashboardChartsData | null,
    branches,
  }
}
