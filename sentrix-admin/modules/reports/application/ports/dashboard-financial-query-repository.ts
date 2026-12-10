export interface DashboardFinancialFilters {
  expensesStart?: string | null
  expensesEnd?: string | null
  expensesBranch?: string | null
  inventoryBranch?: string | null
  salesBranch?: string | null
  salesStart?: string | null
  salesEnd?: string | null
}

export interface DashboardFinancialQueryRepository {
  getSummary(filters: DashboardFinancialFilters): Promise<{
    expenses: {
      total: number
      count: number
    }
    inventory: {
      totalProducts: number
      totalInvestment: number
    }
    sales: {
      totalSales: number
      totalInvestment: number
      profit: number
      profitPercentage: number
    }
  }>
}
