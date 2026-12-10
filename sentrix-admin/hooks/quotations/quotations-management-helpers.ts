import type { Quotation } from "@/lib/types"

export interface QuotationStats {
  total: number
  pending: number
  approved: number
  converted: number
  totalValue: number
}

export function paginateQuotations(
  quotations: Quotation[],
  currentPage: number,
  itemsPerPage: number,
) {
  return quotations.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  )
}

export function calculateQuotationStats(quotations: Quotation[]): QuotationStats {
  return {
    total: quotations.length,
    pending: quotations.filter((quotation) => quotation.status === "pending").length,
    approved: quotations.filter((quotation) => quotation.status === "approved").length,
    converted: quotations.filter((quotation) => quotation.status === "converted").length,
    totalValue: quotations.reduce((sum, quotation) => sum + quotation.total, 0),
  }
}

export function getQuotationsEmptyMessage(filters: {
  search: string
  statusFilter: string
  dateFilter: string
  branchFilter: string
}) {
  return filters.search ||
    filters.statusFilter !== "all" ||
    filters.dateFilter !== "all" ||
    filters.branchFilter !== "all"
    ? "No se encontraron cotizaciones con los filtros aplicados"
    : "No hay cotizaciones registradas"
}
