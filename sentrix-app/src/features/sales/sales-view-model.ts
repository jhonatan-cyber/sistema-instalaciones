import type { MobileSale } from "../../types/mobile"

export type SaleDateFilter = "all" | "today" | "week" | "month" | "previous-month" | "year" | "custom"

export type SalesFilters = {
  search: string
  status: string
  paymentMethod: string
  dateFilter: SaleDateFilter
  startDate: string | null
  endDate: string | null
  branchId: string
  limit: number
}

export type SalesRequestFilters = {
  search?: string
  status?: string
  dateFilter: SaleDateFilter
  startDate?: string
  endDate?: string
  branchId?: string
  limit: number
}

export function getSaleAmount(value: number | string | null | undefined): number {
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : 0
}

export function getSaleFinancialSummary(sale: Pick<MobileSale, "total" | "subtotal" | "tax" | "discount" | "payments" | "items">) {
  const subtotalFromItems = sale.items?.reduce((sum, item) => sum + getSaleAmount(item.subtotal), 0) ?? 0
  const totalFromPayments = sale.payments?.reduce((sum, payment) => sum + getSaleAmount(payment.amount), 0) ?? 0
  const tax = getSaleAmount(sale.tax)
  const discount = getSaleAmount(sale.discount)
  const storedSubtotal = getSaleAmount(sale.subtotal)
  const storedTotal = getSaleAmount(sale.total)
  const calculatedTotal = subtotalFromItems + tax - discount
  const total = storedTotal > 0
    ? storedTotal
    : calculatedTotal > 0
      ? calculatedTotal
      : totalFromPayments
  const subtotal = storedSubtotal > 0
    ? storedSubtotal
    : subtotalFromItems > 0
      ? subtotalFromItems
      : Math.max(0, total - tax + discount)

  return { subtotal, tax, discount, total }
}

export function filterSalesByPaymentMethod(sales: MobileSale[], paymentMethod: string): MobileSale[] {
  const method = paymentMethod.trim().toLocaleLowerCase()
  if (!method || method === "all") return sales

  return sales.filter((sale) => {
    const saleMethod = sale.paymentMethod.trim().toLocaleLowerCase()
    if (saleMethod === method) return true
    if (method === "mixto" || saleMethod !== "mixto") return false
    return sale.payments?.some((payment) => payment.method.trim().toLocaleLowerCase() === method) ?? false
  })
}

export function getSalePaymentBreakdown(sale: Pick<MobileSale, "paymentMethod" | "payments" | "total" | "subtotal" | "tax" | "discount" | "items">) {
  return sale.payments?.length
    ? sale.payments
    : [{ method: sale.paymentMethod, amount: getSaleFinancialSummary(sale).total }]
}

export function getPaymentMethodLabel(method: string) {
  const labels: Record<string, string> = {
    efectivo: "Efectivo",
    transferencia: "Transferencia",
    tarjeta: "Tarjeta",
    qr: "QR",
    credito: "Crédito",
    cheque: "Cheque",
    mixto: "Mixto",
  }
  return labels[method.toLocaleLowerCase()] ?? method
}

export function isValidSalesDateRange(startDate: string | null, endDate: string | null) {
  return !startDate || !endDate || endDate >= startDate
}

export function getSalesRequestFilters(filters: SalesFilters): SalesRequestFilters {
  const dateRangeIsValid = isValidSalesDateRange(filters.startDate, filters.endDate)
  const dateFilter = filters.dateFilter === "custom" && !dateRangeIsValid ? "all" : filters.dateFilter

  return {
    search: filters.search.trim() || undefined,
    status: filters.status === "all" ? undefined : filters.status,
    dateFilter,
    startDate: dateFilter === "custom" ? filters.startDate ?? undefined : undefined,
    endDate: dateFilter === "custom" ? filters.endDate ?? undefined : undefined,
    branchId: filters.branchId === "all" ? undefined : filters.branchId,
    limit: filters.limit,
  }
}