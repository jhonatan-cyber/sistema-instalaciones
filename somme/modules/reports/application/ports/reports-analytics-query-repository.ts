export interface ReportsAnalyticsFilters {
  startDate?: string | null
  endDate?: string | null
  branchId?: string | null
}

export interface ReportsAnalyticsQueryRepository {
  getAnalytics(filters: ReportsAnalyticsFilters): Promise<{
    customerRetention: number
    averageOrderValue: number
    conversionRate: number
    topSellingHours: Array<{ hour: string; sales: number }>
    salesTrend: Array<{ date: string; sales: number; forecast: number }>
    customerSegments: Array<{ segment: string; count: number; value: number }>
    productPerformance: Array<{
      product: string
      sales: number
      profit: number
      stock: number
      quantity: number
    }>
    branchPerformance: Array<{
      branch: string
      sales: number
      customers: number
      orders: number
    }>
    withdrawalStats: {
      total: number
      items: number
      byReason: Array<{ reason: string; quantity: number }>
    }
  }>
}
