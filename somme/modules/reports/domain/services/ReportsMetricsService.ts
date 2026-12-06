/**
 * ReportsMetricsService - Pure domain logic for report calculations
 * NO Prisma imports - framework-agnostic business rules
 */

export interface FinancialMetric {
  label: string
  value: number
  change?: number
  trend?: "up" | "down" | "neutral"
}

export interface SalesMetric {
  totalSales: number
  totalProfit: number
  profitMargin: number
  averageOrderValue: number
}

export interface InventoryMetric {
  totalProducts: number
  totalInvestment: number
  lowStockCount: number
  outOfStockCount: number
}

/**
 * Calculate profit from sales and costs
 */
export function calculateProfit(sales: number, costs: number): number {
  return Number(sales ?? 0) - Number(costs ?? 0)
}

/**
 * Calculate profit margin percentage
 */
export function calculateProfitMargin(sales: number, profit: number): number {
  const totalSales = Number(sales ?? 0)
  if (totalSales === 0) return 0
  return (Number(profit ?? 0) / totalSales) * 100
}

/**
 * Calculate average order value
 */
export function calculateAverageOrderValue(totalSales: number, orderCount: number): number {
  const sales = Number(totalSales ?? 0)
  const count = Number(orderCount ?? 0)
  if (count === 0) return 0
  return sales / count
}

/**
 * Calculate period-over-period change percentage
 */
export function calculatePeriodChange(current: number, previous: number): number {
  const curr = Number(current ?? 0)
  const prev = Number(previous ?? 0)
  if (prev === 0) return curr > 0 ? 100 : 0
  return ((curr - prev) / prev) * 100
}

/**
 * Determine trend direction from change value
 */
export function determineTrend(change: number): "up" | "down" | "neutral" {
  if (change > 2) return "up"
  if (change < -2) return "down"
  return "neutral"
}

/**
 * Calculate investment from inventory stock and prices
 */
export function calculateInventoryInvestment(
  items: Array<{ stock: number; purchasePrice: number }>,
): number {
  return items.reduce((total, item) => {
    return total + Number(item.stock ?? 0) * Number(item.purchasePrice ?? 0)
  }, 0)
}

/**
 * Aggregate financial data for reports
 */
export function aggregateFinancialData(input: {
  totalIncome: number
  totalExpenses: number
  totalPurchases: number
}): {
  netProfit: number
  profitMargin: number
  expenseRatio: number
} {
  const income = Number(input.totalIncome ?? 0)
  const expenses = Number(input.totalExpenses ?? 0)
  const purchases = Number(input.totalPurchases ?? 0)

  const netProfit = income - expenses
  const profitMargin = income > 0 ? (netProfit / income) * 100 : 0
  const expenseRatio = income > 0 ? (expenses / income) * 100 : 0

  return { netProfit, profitMargin, expenseRatio }
}

/**
 * Build sales by hour distribution from raw data
 */
export function buildHourlyDistribution(
  sales: Array<{ date: Date | string; total: number }>,
): Array<{ hour: string; total: number; orders: number }> {
  const hourlyMap = new Map<string, { total: number; orders: number }>()

  for (const sale of sales) {
    const date = new Date(sale.date)
    const hour = date.getHours().toString().padStart(2, "0") + ":00"
    const existing = hourlyMap.get(hour)

    if (existing) {
      existing.total += Number(sale.total ?? 0)
      existing.orders += 1
    } else {
      hourlyMap.set(hour, { total: Number(sale.total ?? 0), orders: 1 })
    }
  }

  return Array.from(hourlyMap.entries())
    .map(([hour, data]) => ({ hour, total: data.total, orders: data.orders }))
    .sort((a, b) => a.hour.localeCompare(b.hour))
}

/**
 * Group sales by branch from raw data
 */
export function groupSalesByBranch(
  sales: Array<{ branchName: string; total: number }>,
): Array<{ branch: string; total: number }> {
  const branchMap = new Map<string, number>()

  for (const sale of sales) {
    const existing = branchMap.get(sale.branchName)
    if (existing !== undefined) {
      branchMap.set(sale.branchName, existing + Number(sale.total ?? 0))
    } else {
      branchMap.set(sale.branchName, Number(sale.total ?? 0))
    }
  }

  return Array.from(branchMap.entries())
    .map(([branch, total]) => ({ branch, total }))
    .sort((a, b) => b.total - a.total)
}

/**
 * Check if inventory levels are healthy
 */
export function assessInventoryHealth(input: {
  totalProducts: number
  lowStockCount: number
  outOfStockCount: number
}): "healthy" | "warning" | "critical" {
  const total = Number(input.totalProducts ?? 0)
  if (total === 0) return "critical"

  const lowStockRatio = input.lowStockCount / total
  const outOfStockRatio = input.outOfStockCount / total

  if (outOfStockRatio > 0.1 || lowStockRatio > 0.3) {
    return "critical"
  }

  if (outOfStockRatio > 0.05 || lowStockRatio > 0.15) {
    return "warning"
  }

  return "healthy"
}