import type { Purchase } from "@/lib/types"

export interface PurchaseStats {
  total: number
  pending: number
  completed: number
  cancelled: number
  totalAmount: number
}

export function paginatePurchases(
  purchases: Purchase[],
  currentPage: number,
  itemsPerPage: number,
) {
  return purchases.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  )
}

export function calculatePurchaseStats(purchases: Purchase[]): PurchaseStats {
  return {
    total: purchases.length,
    pending: purchases.filter((purchase) => purchase.status === "pending").length,
    completed: purchases.filter((purchase) => purchase.status === "completed").length,
    cancelled: purchases.filter((purchase) => purchase.status === "cancelled").length,
    totalAmount: purchases.reduce((sum, purchase) => sum + purchase.total, 0),
  }
}

export function getPurchasesEmptyMessage(filters: {
  search: string
  statusFilter: string
  dateFilter: string
}) {
  return filters.search ||
    filters.statusFilter !== "all" ||
    filters.dateFilter !== "all"
    ? "No se encontraron compras con los filtros aplicados"
    : "No hay compras registradas"
}
