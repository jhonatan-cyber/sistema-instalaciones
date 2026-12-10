import { describe, expect, it } from "vitest"
import {
  resolveDashboardChartsPeriod,
  resolveDashboardChartsStartDate,
} from "./dashboard-charts"

describe("dashboard-charts domain", () => {
  it("falls back to 7days for unknown periods", () => {
    expect(resolveDashboardChartsPeriod("weird")).toBe("7days")
    expect(resolveDashboardChartsPeriod("30days")).toBe("30days")
  })

  it("calculates the period start date", () => {
    const now = new Date("2026-04-24T00:00:00.000Z")

    expect(resolveDashboardChartsStartDate("7days", now).toISOString()).toBe(
      "2026-04-17T00:00:00.000Z",
    )
    expect(resolveDashboardChartsStartDate("year", now).toISOString()).toBe(
      "2025-04-24T00:00:00.000Z",
    )
  })
})
