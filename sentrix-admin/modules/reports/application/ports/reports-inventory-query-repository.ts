export interface ReportsInventoryFilters {
  branchId?: string | null
  categoryId?: string | null
  compare?: boolean
}

export interface ReportsInventoryQueryRepository {
  getReport(filters: ReportsInventoryFilters): Promise<{
    totalProducts: number
    totalValue: number
    totalSaleValue: number
    potentialProfit: number
    lowStockCount: number
    outOfStockCount: number
    productsByCategory: Array<{
      category: string
      count: number
      value: number
      saleValue: number
    }>
    productsByBranch: Array<{
      branch: string
      count: number
      value: number
    }>
    lowStockProducts: Array<{
      name: string
      code: string
      category: string
      branch: string
      stock: number
      minimumStock: number
      purchasePrice: number
      salePrice: number
    }>
    outOfStockProducts: Array<{
      name: string
      code: string
      category: string
      branch: string
      minimumStock: number
      purchasePrice: number
      salePrice: number
    }>
    rotation: Array<{
      name: string
      code: string | null
      category: string
      branch: string
      stock: number
      soldQty90d: number
      revenue90d: number
      profit90d: number
      purchasePrice: number
      salePrice: number
    }>
    comparison?: {
      totalSoldQty: number
      totalRevenue: number
      totalProfit: number
    }
    productList: Array<{
      name: string
      code: string
      category: string
      branch: string
      stock: number
      minimumStock: number
      purchasePrice: number
      salePrice: number
      stockValue: number
      saleValue: number
      status: string
    }>
  }>
}
