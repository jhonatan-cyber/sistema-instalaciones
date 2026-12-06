export interface ReportsFinancialFilters {
  startDate?: string | null
  endDate?: string | null
  branchId?: string | null
  compare?: boolean
}

export interface ReportsFinancialQueryRepository {
  getReport(filters: ReportsFinancialFilters): Promise<{
    totalIncome: number
    totalExpenses: number
    totalPurchases: number
    netProfit: number
    profitMargin: number
    roi: number
    accountsReceivable: number
    accountsPayable: number
    incomeByDay: Array<{ date: string; income: number; expenses: number; profit: number }>
    expensesByCategory: Array<{ category: string; amount: number }>
    incomeByPaymentMethod: Array<{ method: string; amount: number }>
    cashFlow: Array<{ date: string; inflow: number; outflow: number; balance: number }>
    profitByBranch: Array<{ branch: string; income: number; expenses: number; profit: number }>
    comparison?:
      | {
          totalIncome: number
          totalExpenses: number
          netProfit: number
          profitMargin: number
        }
      | undefined
  }>
}
