type UnknownRecord = Record<string, unknown>

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === "object" ? (value as UnknownRecord) : {}
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function getField(value: unknown, key: string) {
  return asRecord(value)[key]
}

function normalizeNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}

function normalizeText(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim().length > 0 ? value : fallback
}

function sortByStringKey<T extends Record<string, unknown>>(items: T[], key: keyof T) {
  return [...items].sort((a, b) =>
    String(a[key] ?? "").localeCompare(String(b[key] ?? "")),
  )
}

export function presentDashboardFinancialSummary(summary: unknown) {
  const summaryRecord = asRecord(summary)
  const expenses = asRecord(summaryRecord.expenses)
  const inventory = asRecord(summaryRecord.inventory)
  const sales = asRecord(summaryRecord.sales)

  return {
    expenses: {
      total: normalizeNumber(expenses.total),
      count: normalizeNumber(expenses.count),
    },
    inventory: {
      totalProducts: normalizeNumber(inventory.totalProducts),
      totalInvestment: normalizeNumber(inventory.totalInvestment),
    },
    sales: {
      totalSales: normalizeNumber(sales.totalSales),
      totalInvestment: normalizeNumber(sales.totalInvestment),
      profit: normalizeNumber(sales.profit),
      profitPercentage: normalizeNumber(sales.profitPercentage),
    },
  }
}

export function presentDashboardStats(stats: unknown) {
  const statsRecord = asRecord(stats)

  return {
    todaySalesTotal: normalizeNumber(statsRecord.todaySalesTotal),
    todaySalesCount: normalizeNumber(statsRecord.todaySalesCount),
    salesByBranch: asArray(statsRecord.salesByBranch).map((item) => ({
      branch: normalizeText(getField(item, "branch"), "Sin sucursal"),
      total: normalizeNumber(getField(item, "total")),
      count: normalizeNumber(getField(item, "count")),
    })),
    totalProducts: normalizeNumber(statsRecord.totalProducts),
    lowStockCount: normalizeNumber(statsRecord.lowStockCount),
    pendingCommissionsTotal: normalizeNumber(statsRecord.pendingCommissionsTotal),
    pendingCommissionsCount: normalizeNumber(statsRecord.pendingCommissionsCount),
    recentSales: asArray(statsRecord.recentSales).map((item) => ({
      id: normalizeText(getField(item, "id"), ""),
      date: normalizeText(getField(item, "date"), ""),
      clientId: (() => {
        const value = getField(item, "clientId")
        return typeof value === "string" && value.length > 0 ? value : null
      })(),
      clientName: normalizeText(getField(item, "clientName"), "Cliente no encontrado"),
      sellerUserId: normalizeText(getField(item, "sellerUserId"), ""),
      sellerName: normalizeText(getField(item, "sellerName"), "Vendedor no encontrado"),
      subtotal: normalizeNumber(getField(item, "subtotal")),
      tax: normalizeNumber(getField(item, "tax")),
      discount: normalizeNumber(getField(item, "discount")),
      total: normalizeNumber(getField(item, "total")),
      paymentMethod: normalizeText(getField(item, "paymentMethod"), "efectivo"),
      payments: asArray(getField(item, "payments")).map((payment) => ({
        method: normalizeText(getField(payment, "method"), "efectivo"),
        amount: normalizeNumber(getField(payment, "amount")),
      })),
      status: normalizeText(getField(item, "status"), ""),
      createdAt: normalizeText(getField(item, "createdAt"), ""),
    })),
    lowStockProducts: asArray(statsRecord.lowStockProducts).map((item) => ({
      id: normalizeText(getField(item, "id"), ""),
      code: normalizeText(getField(item, "code"), "-"),
      name: normalizeText(getField(item, "name"), "Desconocido"),
      category: normalizeText(getField(item, "category"), "Sin categoria"),
      categoryId: (() => {
        const value = getField(item, "categoryId")
        return typeof value === "string" && value.length > 0 ? value : null
      })(),
      purchasePrice: normalizeNumber(getField(item, "purchasePrice")),
      salePrice: normalizeNumber(getField(item, "salePrice")),
      stock: normalizeNumber(getField(item, "stock")),
      minimumStock: normalizeNumber(getField(item, "minimumStock")),
      unit: normalizeText(getField(item, "unit"), "unidad"),
      supplierId: null,
      supplierName: normalizeText(getField(item, "supplierName"), "Sin sucursal"),
      createdAt: normalizeText(getField(item, "createdAt"), ""),
    })),
    operationalAlerts: asArray(statsRecord.operationalAlerts).map((item) => ({
      id: normalizeText(getField(item, "id"), ""),
      severity: ["high", "medium", "info"].includes(String(getField(item, "severity")))
        ? (getField(item, "severity") as "high" | "medium" | "info")
        : "info",
      title: normalizeText(getField(item, "title"), ""),
      description: normalizeText(getField(item, "description"), ""),
      href: normalizeText(getField(item, "href"), ""),
      metric: normalizeNumber(getField(item, "metric")),
    })),
  }
}

export function presentDashboardCharts(charts: unknown) {
  const chartsRecord = asRecord(charts)

  return {
    salesByDay: sortByStringKey(
      asArray(chartsRecord.salesByDay).map((item) => ({
        date: normalizeText(getField(item, "date"), ""),
        total: normalizeNumber(getField(item, "total")),
      })),
      "date",
    ),
    topProducts: asArray(chartsRecord.topProducts)
      .map((item) => ({
        name: normalizeText(getField(item, "name"), "Desconocido"),
        quantity: normalizeNumber(getField(item, "quantity")),
        total: normalizeNumber(getField(item, "total")),
      }))
      .sort((a, b) => b.total - a.total),
    salesByCategory: sortByStringKey(
      asArray(chartsRecord.salesByCategory).map((item) => ({
        category: normalizeText(getField(item, "category"), "Sin categoria"),
        total: normalizeNumber(getField(item, "total")),
      })),
      "category",
    ),
    paymentMethods: sortByStringKey(
      asArray(chartsRecord.paymentMethods).map((item) => ({
        method: normalizeText(getField(item, "method"), "efectivo"),
        count: normalizeNumber(getField(item, "count")),
        total: normalizeNumber(getField(item, "total")),
      })),
      "method",
    ),
  }
}

export function presentReportsAnalytics(analytics: unknown) {
  const analyticsRecord = asRecord(analytics)
  const withdrawalStats = asRecord(analyticsRecord.withdrawalStats)

  return {
    customerRetention: normalizeNumber(analyticsRecord.customerRetention),
    averageOrderValue: normalizeNumber(analyticsRecord.averageOrderValue),
    conversionRate: normalizeNumber(analyticsRecord.conversionRate),
    topSellingHours: sortByStringKey(
      asArray(analyticsRecord.topSellingHours).map((item) => ({
        hour: normalizeText(getField(item, "hour"), "00:00"),
        sales: normalizeNumber(getField(item, "sales")),
      })),
      "hour",
    ),
    salesTrend: sortByStringKey(
      asArray(analyticsRecord.salesTrend).map((item) => ({
        date: normalizeText(getField(item, "date"), ""),
        sales: normalizeNumber(getField(item, "sales")),
        forecast: normalizeNumber(getField(item, "forecast")),
      })),
      "date",
    ),
    customerSegments: sortByStringKey(
      asArray(analyticsRecord.customerSegments).map((item) => ({
        segment: normalizeText(getField(item, "segment"), "Sin segmento"),
        count: normalizeNumber(getField(item, "count")),
        value: normalizeNumber(getField(item, "value")),
      })),
      "segment",
    ),
    productPerformance: asArray(analyticsRecord.productPerformance)
      .map((item) => ({
        product: normalizeText(getField(item, "product"), "Desconocido"),
        sales: normalizeNumber(getField(item, "sales")),
        profit: normalizeNumber(getField(item, "profit")),
        stock: normalizeNumber(getField(item, "stock")),
        quantity: normalizeNumber(getField(item, "quantity")),
      }))
      .sort((a, b) => b.sales - a.sales),
    branchPerformance: sortByStringKey(
      asArray(analyticsRecord.branchPerformance).map((item) => ({
        branch: normalizeText(getField(item, "branch"), "Sin sucursal"),
        sales: normalizeNumber(getField(item, "sales")),
        customers: normalizeNumber(getField(item, "customers")),
        orders: normalizeNumber(getField(item, "orders")),
      })),
      "branch",
    ),
    withdrawalStats: {
      total: normalizeNumber(withdrawalStats.total),
      items: normalizeNumber(withdrawalStats.items),
      byReason: sortByStringKey(
        asArray(withdrawalStats.byReason).map((item) => ({
          reason: normalizeText(getField(item, "reason"), "Sin motivo"),
          quantity: normalizeNumber(getField(item, "quantity")),
        })),
        "reason",
      ),
    },
  }
}

export function presentReportsFinancial(report: unknown) {
  const reportRecord = asRecord(report)
  const comparison = asRecord(reportRecord.comparison)

  return {
    totalIncome: normalizeNumber(reportRecord.totalIncome),
    totalExpenses: normalizeNumber(reportRecord.totalExpenses),
    totalPurchases: normalizeNumber(reportRecord.totalPurchases),
    netProfit: normalizeNumber(reportRecord.netProfit),
    profitMargin: normalizeNumber(reportRecord.profitMargin),
    roi: normalizeNumber(reportRecord.roi),
    incomeByDay: sortByStringKey(
      asArray(reportRecord.incomeByDay).map((item) => ({
        date: normalizeText(getField(item, "date"), ""),
        income: normalizeNumber(getField(item, "income")),
        expenses: normalizeNumber(getField(item, "expenses")),
        profit: normalizeNumber(getField(item, "profit")),
      })),
      "date",
    ),
    expensesByCategory: sortByStringKey(
      asArray(reportRecord.expensesByCategory).map((item) => ({
        category: normalizeText(getField(item, "category"), "Otros"),
        amount: normalizeNumber(getField(item, "amount")),
      })),
      "category",
    ),
    incomeByPaymentMethod: sortByStringKey(
      asArray(reportRecord.incomeByPaymentMethod).map((item) => ({
        method: normalizeText(getField(item, "method"), "efectivo"),
        amount: normalizeNumber(getField(item, "amount")),
      })),
      "method",
    ),
    cashFlow: sortByStringKey(
      asArray(reportRecord.cashFlow).map((item) => ({
        date: normalizeText(getField(item, "date"), ""),
        inflow: normalizeNumber(getField(item, "inflow")),
        outflow: normalizeNumber(getField(item, "outflow")),
        balance: normalizeNumber(getField(item, "balance")),
      })),
      "date",
    ),
    profitByBranch: sortByStringKey(
      asArray(reportRecord.profitByBranch).map((item) => ({
        branch: normalizeText(getField(item, "branch"), "Sin sucursal"),
        income: normalizeNumber(getField(item, "income")),
        expenses: normalizeNumber(getField(item, "expenses")),
        profit: normalizeNumber(getField(item, "profit")),
      })),
      "branch",
    ),
    comparison:
      Object.keys(comparison).length > 0
        ? {
            totalIncome: normalizeNumber(comparison.totalIncome),
            totalExpenses: normalizeNumber(comparison.totalExpenses),
            netProfit: normalizeNumber(comparison.netProfit),
            profitMargin: normalizeNumber(comparison.profitMargin),
          }
        : undefined,
  }
}

export function presentReportsInventory(report: unknown) {
  const reportRecord = asRecord(report)

  return {
    totalProducts: normalizeNumber(reportRecord.totalProducts),
    totalValue: normalizeNumber(reportRecord.totalValue),
    totalSaleValue: normalizeNumber(reportRecord.totalSaleValue),
    potentialProfit: normalizeNumber(reportRecord.potentialProfit),
    lowStockCount: normalizeNumber(reportRecord.lowStockCount),
    outOfStockCount: normalizeNumber(reportRecord.outOfStockCount),
    productsByCategory: sortByStringKey(
      asArray(reportRecord.productsByCategory).map((item) => ({
        category: normalizeText(getField(item, "category"), "Sin categoria"),
        count: normalizeNumber(getField(item, "count")),
        value: normalizeNumber(getField(item, "value")),
        saleValue: normalizeNumber(getField(item, "saleValue")),
      })),
      "category",
    ),
    productsByBranch: sortByStringKey(
      asArray(reportRecord.productsByBranch).map((item) => ({
        branch: normalizeText(getField(item, "branch"), "Sin sucursal"),
        count: normalizeNumber(getField(item, "count")),
        value: normalizeNumber(getField(item, "value")),
      })),
      "branch",
    ),
    lowStockProducts: sortByStringKey(
      asArray(reportRecord.lowStockProducts).map((item) => ({
        name: normalizeText(getField(item, "name"), "Desconocido"),
        code: normalizeText(getField(item, "code"), "-"),
        category: normalizeText(getField(item, "category"), "Sin categoria"),
        branch: normalizeText(getField(item, "branch"), "Sin sucursal"),
        stock: normalizeNumber(getField(item, "stock")),
        minimumStock: normalizeNumber(getField(item, "minimumStock")),
        purchasePrice: normalizeNumber(getField(item, "purchasePrice")),
        salePrice: normalizeNumber(getField(item, "salePrice")),
      })),
      "name",
    ),
    outOfStockProducts: sortByStringKey(
      asArray(reportRecord.outOfStockProducts).map((item) => ({
        name: normalizeText(getField(item, "name"), "Desconocido"),
        code: normalizeText(getField(item, "code"), "-"),
        category: normalizeText(getField(item, "category"), "Sin categoria"),
        branch: normalizeText(getField(item, "branch"), "Sin sucursal"),
        minimumStock: normalizeNumber(getField(item, "minimumStock")),
        purchasePrice: normalizeNumber(getField(item, "purchasePrice")),
        salePrice: normalizeNumber(getField(item, "salePrice")),
      })),
      "name",
    ),
    rotation: asArray(reportRecord.rotation)
      .map((item) => ({
        name: normalizeText(getField(item, "name"), "Desconocido"),
        code: normalizeText(getField(item, "code"), "-"),
        category: normalizeText(getField(item, "category"), "Sin categoria"),
        branch: normalizeText(getField(item, "branch"), "Sin sucursal"),
        stock: normalizeNumber(getField(item, "stock")),
        soldQty90d: normalizeNumber(getField(item, "soldQty90d")),
        revenue90d: normalizeNumber(getField(item, "revenue90d")),
        profit90d: normalizeNumber(getField(item, "profit90d")),
        purchasePrice: normalizeNumber(getField(item, "purchasePrice")),
        salePrice: normalizeNumber(getField(item, "salePrice")),
      }))
      .sort((a, b) => b.revenue90d - a.revenue90d),
    comparison: (() => {
      const comp = asRecord(reportRecord.comparison)
      if (!comp || Object.keys(comp).length === 0) return undefined
      return {
        totalSoldQty: normalizeNumber(comp.totalSoldQty),
        totalRevenue: normalizeNumber(comp.totalRevenue),
        totalProfit: normalizeNumber(comp.totalProfit),
      }
    })(),
    productList: sortByStringKey(
      asArray(reportRecord.productList).map((item) => ({
        name: normalizeText(getField(item, "name"), "Desconocido"),
        code: normalizeText(getField(item, "code"), "-"),
        category: normalizeText(getField(item, "category"), "Sin categoria"),
        branch: normalizeText(getField(item, "branch"), "Sin sucursal"),
        stock: normalizeNumber(getField(item, "stock")),
        minimumStock: normalizeNumber(getField(item, "minimumStock")),
        purchasePrice: normalizeNumber(getField(item, "purchasePrice")),
        salePrice: normalizeNumber(getField(item, "salePrice")),
        stockValue: normalizeNumber(getField(item, "stockValue")),
        saleValue: normalizeNumber(getField(item, "saleValue")),
        status: normalizeText(getField(item, "status"), "ok"),
      })),
      "name",
    ),
  }
}

export function presentReportsSales(report: unknown) {
  const reportRecord = asRecord(report)
  const comparison = asRecord(reportRecord.comparison)

  return {
    totalSales: normalizeNumber(reportRecord.totalSales),
    totalOrders: normalizeNumber(reportRecord.totalOrders),
    averageTicket: normalizeNumber(reportRecord.averageTicket),
    totalCustomers: normalizeNumber(reportRecord.totalCustomers),
    totalItems: normalizeNumber(reportRecord.totalItems),
    cancelledSales: normalizeNumber(reportRecord.cancelledSales),
    totalInvestment: normalizeNumber(reportRecord.totalInvestment),
    totalProfit: normalizeNumber(reportRecord.totalProfit),
    profitMargin: normalizeNumber(reportRecord.profitMargin),
    salesByDay: sortByStringKey(
      asArray(reportRecord.salesByDay).map((item) => ({
        date: normalizeText(getField(item, "date"), ""),
        total: normalizeNumber(getField(item, "total")),
        orders: normalizeNumber(getField(item, "orders")),
      })),
      "date",
    ),
    topProducts: asArray(reportRecord.topProducts)
      .map((item) => ({
        name: normalizeText(getField(item, "name"), "Desconocido"),
        quantity: normalizeNumber(getField(item, "quantity")),
        total: normalizeNumber(getField(item, "total")),
        investment: normalizeNumber(getField(item, "investment")),
        profit: normalizeNumber(getField(item, "profit")),
      }))
      .sort((a, b) => b.total - a.total),
    salesByBranch: sortByStringKey(
      asArray(reportRecord.salesByBranch).map((item) => ({
        branch: normalizeText(getField(item, "branch"), "Sin sucursal"),
        total: normalizeNumber(getField(item, "total")),
        count: normalizeNumber(getField(item, "count")),
      })),
      "branch",
    ),
    salesByPaymentMethod: sortByStringKey(
      asArray(reportRecord.salesByPaymentMethod).map((item) => ({
        method: normalizeText(getField(item, "method"), "efectivo"),
        total: normalizeNumber(getField(item, "total")),
        count: normalizeNumber(getField(item, "count")),
        percentage: normalizeNumber(getField(item, "percentage")),
      })),
      "method",
    ),
    salesByHour: sortByStringKey(
      asArray(reportRecord.salesByHour).map((item) => ({
        hour: normalizeText(getField(item, "hour"), "00:00"),
        total: normalizeNumber(getField(item, "total")),
        orders: normalizeNumber(getField(item, "orders")),
      })),
      "hour",
    ),
    salesList: sortByStringKey(
      asArray(reportRecord.salesList).map((item) => ({
        id: normalizeText(getField(item, "id"), ""),
        date: normalizeText(getField(item, "date"), ""),
        client: normalizeText(getField(item, "client"), "Sin cliente"),
        seller: normalizeText(getField(item, "seller"), "Sin vendedor"),
        branch: normalizeText(getField(item, "branch"), "Sin sucursal"),
        paymentMethod: normalizeText(getField(item, "paymentMethod"), "efectivo"),
        payments: asArray(getField(item, "payments")).map((payment) => ({
          method: normalizeText(getField(payment, "method"), "efectivo"),
          amount: normalizeNumber(getField(payment, "amount")),
        })),
        products: normalizeText(getField(item, "products"), "-"),
        subtotal: normalizeNumber(getField(item, "subtotal")),
        discount: normalizeNumber(getField(item, "discount")),
        total: normalizeNumber(getField(item, "total")),
        investment: normalizeNumber(getField(item, "investment")),
        profit: normalizeNumber(getField(item, "profit")),
      })),
      "date",
    ),
    comparison:
      Object.keys(comparison).length > 0
        ? {
            totalSales: normalizeNumber(comparison.totalSales),
            totalOrders: normalizeNumber(comparison.totalOrders),
            averageTicket: normalizeNumber(comparison.averageTicket),
            totalCustomers: normalizeNumber(comparison.totalCustomers),
          }
        : undefined,
  }
}

export function presentAdaptiveDashboard(stats: Record<string, unknown>) {
  const normalizedStats: Record<string, unknown> = {}

  for (const [module, value] of Object.entries(stats)) {
    if (!value || typeof value !== "object") {
      continue
    }

    normalizedStats[module] = Object.fromEntries(
      Object.entries(value).map(([key, fieldValue]) => {
        if (typeof fieldValue === "number") {
          return [key, normalizeNumber(fieldValue)]
        }

        if (typeof fieldValue === "string") {
          return [key, normalizeText(fieldValue, "")]
        }

        return [key, fieldValue]
      }),
    )
  }

  return Object.fromEntries(
    Object.entries(normalizedStats).sort(([left], [right]) => left.localeCompare(right)),
  )
}
