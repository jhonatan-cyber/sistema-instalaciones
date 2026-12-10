export type DashboardChartsPeriod = "7days" | "30days" | "90days" | "year"

export function resolveDashboardChartsPeriod(value?: string | null): DashboardChartsPeriod {
  if (value === "30days" || value === "90days" || value === "year") {
    return value
  }

  return "7days"
}

export function resolveDashboardChartsStartDate(
  period: DashboardChartsPeriod,
  now = new Date(),
) {
  const startDate = new Date(now)

  if (period === "7days") {
    startDate.setDate(startDate.getDate() - 7)
  } else if (period === "30days") {
    startDate.setDate(startDate.getDate() - 30)
  } else if (period === "90days") {
    startDate.setDate(startDate.getDate() - 90)
  } else if (period === "year") {
    startDate.setFullYear(startDate.getFullYear() - 1)
  }

  return startDate
}
