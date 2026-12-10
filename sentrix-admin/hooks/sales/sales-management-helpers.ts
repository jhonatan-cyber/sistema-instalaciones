import type { Sale } from "@/lib/types"

export interface SaleStats {
  total: number
  pending: number
  completed: number
  cancelled: number
  totalAmount: number
  completedAmount: number
  cancelledAmount: number
}

export function paginateSales(
  sales: Sale[],
  currentPage: number,
  itemsPerPage: number,
) {
  return sales.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  )
}

export function calculateSaleStats(sales: Sale[]): SaleStats {
  const total = sales.length
  const pending = sales.filter((sale) => sale.status === "pendiente").length
  const completed = sales.filter((sale) => sale.status === "completada").length
  const cancelled = sales.filter((sale) => sale.status === "cancelada").length
  const completedAmount = sales
    .filter((sale) => sale.status === "completada")
    .reduce((sum, sale) => sum + sale.total, 0)
  const cancelledAmount = sales
    .filter((sale) => sale.status === "cancelada")
    .reduce((sum, sale) => sum + sale.total, 0)

  return {
    total,
    pending,
    completed,
    cancelled,
    totalAmount: completedAmount - cancelledAmount,
    completedAmount,
    cancelledAmount,
  }
}

export function getSalesEmptyMessage(filters: {
  search: string
  statusFilter: string
  paymentMethodFilter: string
  dateFilter: string
  branchFilter: string
}) {
  return filters.search ||
    filters.statusFilter !== "all" ||
    filters.paymentMethodFilter !== "all" ||
    filters.dateFilter !== "all" ||
    filters.branchFilter !== "all"
    ? "No se encontraron ventas con los filtros aplicados"
    : "No hay ventas registradas"
}
