import {
  resolveDashboardChartsPeriod,
  type DashboardChartsPeriod,
} from "../../domain/dashboard-charts"
import type { DashboardChartsQueryRepository } from "../ports/dashboard-charts-query-repository"

export class GetDashboardChartsUseCase {
  constructor(private readonly repository: DashboardChartsQueryRepository) {}

  async execute(input: { period?: string | null }) {
    const period: DashboardChartsPeriod = resolveDashboardChartsPeriod(input.period)

    return this.repository.getCharts({ period })
  }
}
