import type { Product } from "@/lib/types"

export interface InventoryStats {
  total: number
  active: number
  lowStock: number
  inventoryValue: number
  potentialProfit: number
}

export function calculateInventoryStats(products: Product[]): InventoryStats {
  const total = products.length
  const active = products.filter((product) => product.active).length
  const lowStock = products.filter((product) => (product.lowStockBranchCount ?? 0) > 0).length
  const inventoryValue = products.reduce((sum, product) => {
    const stock = product.totalStock ?? product.stock
    return sum + stock * (product.purchasePrice || 0)
  }, 0)
  const potentialProfit = products.reduce((sum, product) => {
    const stock = product.totalStock ?? product.stock
    return sum + stock * ((product.salePrice || 0) - (product.purchasePrice || 0))
  }, 0)

  return { total, active, lowStock, inventoryValue, potentialProfit }
}

export function getInventoryEmptyMessage(filters: {
  search: string
  categoryFilter: string
  subcategoryFilter: string
  supplierFilter: string
  brandFilter: string
}) {
  return filters.search ||
    filters.categoryFilter !== "all" ||
    filters.subcategoryFilter !== "all" ||
    filters.supplierFilter !== "all" ||
    filters.brandFilter !== "all"
    ? "No se encontraron productos con los filtros aplicados"
    : "No hay productos registrados"
}
