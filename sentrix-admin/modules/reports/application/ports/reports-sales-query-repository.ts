export interface ReportsSalesFilters {
  startDate?: string | null
  endDate?: string | null
  branchId?: string | null
  compare?: boolean
  compareStartDate?: string | null
  compareEndDate?: string | null
}

export interface ReportsSalesQueryRepository {
  getReport(filters: ReportsSalesFilters): Promise<{
    totalSales: number
    totalOrders: number
    averageTicket: number
    totalCustomers: number
    totalItems: number
    cancelledSales: number
    totalInvestment: number
    totalProfit: number
    profitMargin: number
    salesByDay: Array<{ date: string; total: number; orders: number }>
    topProducts: Array<{
      name: string
      quantity: number
      total: number
      investment: number
      profit: number
    }>
    salesByBranch: Array<{ branch: string; total: number }>
    salesByPaymentMethod: Array<{
      method: string
      total: number
      count: number
      percentage: number
    }>
    salesByHour: Array<{ hour: string; total: number; orders: number }>
    salesList: Array<{
      id: string
      date: string
      client: string
      seller: string
      branch: string
      paymentMethod: string
      products: string
      subtotal: number
      discount: number
      total: number
      investment: number
      profit: number
    }>
    comparison?:
      | {
          totalSales: number
          totalOrders: number
          averageTicket: number
          totalCustomers: number
        }
      | undefined
  }>
}
