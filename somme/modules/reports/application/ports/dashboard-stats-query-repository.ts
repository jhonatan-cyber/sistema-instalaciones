export interface DashboardStatsQueryRepository {
  getStats(branchId?: string): Promise<{
    todaySalesTotal: number
    todaySalesCount: number
    totalProducts: number
    lowStockCount: number
    pendingCommissionsTotal: number
    pendingCommissionsCount: number
    recentSales: Array<{
      id: string
      date: string
      clientId: string | null
      clientName: string
      sellerUserId: string
      sellerName: string
      subtotal: number
      tax: number
      discount: number
      total: number
      paymentMethod: string
      status: string
      createdAt: string
    }>
    lowStockProducts: Array<{
      id: string
      code: string
      name: string
      category: string
      categoryId: string | null
      purchasePrice: number
      salePrice: number
      stock: number
      minimumStock: number
      unit: string
      supplierId: string | null
      supplierName: string
      createdAt: string
    }>
    operationalAlerts: Array<{
      id: string
      severity: "high" | "medium" | "info"
      title: string
      description: string
      href: string
      metric: number
    }>
  }>
}
