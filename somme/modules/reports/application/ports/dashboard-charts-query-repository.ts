import type { DashboardChartsPeriod } from "../../domain/dashboard-charts"

export interface DashboardChartsQueryRepository {
  getCharts(input: {
    period: DashboardChartsPeriod
  }): Promise<{
    salesByDay: Array<{ date: string; total: number }>
    topProducts: Array<{ name: string; quantity: number; total: number }>
    salesByCategory: Array<{ category: string; total: number }>
    paymentMethods: Array<{ method: string; count: number }>
  }>
}
