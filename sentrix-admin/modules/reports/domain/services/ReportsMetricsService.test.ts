import { describe, expect, it } from "vitest"
import {
  calculateProfit,
  calculateProfitMargin,
  calculateAverageOrderValue,
  calculatePeriodChange,
  determineTrend,
  calculateInventoryInvestment,
  aggregateFinancialData,
  buildHourlyDistribution,
  groupSalesByBranch,
  assessInventoryHealth,
} from "./ReportsMetricsService"

describe("ReportsMetricsService", () => {
  describe("calculateProfit", () => {
    it("calculates simple profit", () => {
      expect(calculateProfit(1000, 700)).toBe(300)
    })

    it("returns negative when costs > sales", () => {
      expect(calculateProfit(500, 1000)).toBe(-500)
    })
  })

  describe("calculateProfitMargin", () => {
    it("calculates margin percentage", () => {
      expect(calculateProfitMargin(1000, 300)).toBeCloseTo(30)
    })

    it("returns 0 for 0 sales", () => {
      expect(calculateProfitMargin(0, 100)).toBe(0)
    })
  })

  describe("calculateAverageOrderValue", () => {
    it("calculates AOV", () => {
      expect(calculateAverageOrderValue(1000, 10)).toBe(100)
    })

    it("avoids division by zero", () => {
      expect(calculateAverageOrderValue(1000, 0)).toBe(0)
    })
  })

  describe("calculatePeriodChange", () => {
    it("calculates positive change", () => {
      expect(calculatePeriodChange(150, 100)).toBeCloseTo(50)
    })

    it("calculates negative change", () => {
      expect(calculatePeriodChange(80, 100)).toBeCloseTo(-20)
    })

    it("returns 100% when previous is 0 and current > 0", () => {
      expect(calculatePeriodChange(100, 0)).toBe(100)
    })
  })

  describe("determineTrend", () => {
    it("detects up trend", () => {
      expect(determineTrend(10)).toBe("up")
    })

    it("detects down trend", () => {
      expect(determineTrend(-10)).toBe("down")
    })

    it("detects neutral trend", () => {
      expect(determineTrend(1)).toBe("neutral")
    })
  })

  describe("calculateInventoryInvestment", () => {
    it("calculates total investment", () => {
      expect(calculateInventoryInvestment([
        { stock: 10, purchasePrice: 50 },
        { stock: 5, purchasePrice: 100 },
      ])).toBe(1000)
    })
  })

  describe("aggregateFinancialData", () => {
    it("calculates net profit and margins", () => {
      const result = aggregateFinancialData({
        totalIncome: 1000,
        totalExpenses: 200,
        totalPurchases: 300,
      })
      expect(result.netProfit).toBe(800)
      expect(result.profitMargin).toBeCloseTo(80)
      expect(result.expenseRatio).toBeCloseTo(20)
    })
  })

  describe("buildHourlyDistribution", () => {
    it("groups sales by hour", () => {
      const distribution = buildHourlyDistribution([
        { date: "2026-01-01T10:30:00", total: 100 },
        { date: "2026-01-01T10:45:00", total: 50 },
        { date: "2026-01-01T14:00:00", total: 200 },
      ])
      expect(distribution).toHaveLength(2)
      expect(distribution.find((d) => d.hour === "10:00")?.total).toBe(150)
      expect(distribution.find((d) => d.hour === "14:00")?.total).toBe(200)
    })
  })

  describe("groupSalesByBranch", () => {
    it("groups by branch name", () => {
      const grouped = groupSalesByBranch([
        { branchName: "Central", total: 100 },
        { branchName: "Norte", total: 200 },
        { branchName: "Central", total: 50 },
      ])
      expect(grouped.find((g) => g.branch === "Central")?.total).toBe(150)
      expect(grouped).toHaveLength(2)
    })
  })

  describe("assessInventoryHealth", () => {
    it("returns critical when out of stock > 10%", () => {
      expect(assessInventoryHealth({ totalProducts: 10, lowStockCount: 0, outOfStockCount: 2 })).toBe("critical")
    })

    it("returns warning at moderate levels", () => {
      expect(assessInventoryHealth({ totalProducts: 20, lowStockCount: 0, outOfStockCount: 2 })).toBe("warning")
    })

    it("returns healthy for low ratios", () => {
      expect(assessInventoryHealth({ totalProducts: 100, lowStockCount: 5, outOfStockCount: 1 })).toBe("healthy")
    })
  })
})
