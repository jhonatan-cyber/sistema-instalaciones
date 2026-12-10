import type { MobileProduct, MobilePurchase } from "../../types/mobile"

export type PurchaseDateFilter = "all" | "today" | "yesterday" | "thisWeek" | "thisMonth" | "lastMonth" | "thisYear"

export function normalizePurchaseStatus(status: string): string {
  if (status === "pendiente") return "borrador"
  if (status === "cancelada") return "anulada"
  if (status === "finalizado") return "pagada"
  return status
}

export function getPurchaseStatusLabel(status: string): string {
  switch (normalizePurchaseStatus(status)) {
    case "borrador": return "Borrador"
    case "recibida": return "Recibida"
    case "parcial": return "Parcial"
    case "pagada": return "Pagada"
    case "anulada": return "Anulada"
    default: return status || "Sin estado"
  }
}

export function filterPurchases(
  purchases: MobilePurchase[],
  filters: { search: string; status: string; date: PurchaseDateFilter; now?: Date },
): MobilePurchase[] {
  const search = normalizeSearch(filters.search)
  const now = filters.now ?? new Date()
  const dateRange = getDateRange(filters.date, now)

  return purchases.filter((purchase) => {
    if (filters.status !== "all" && normalizePurchaseStatus(purchase.status) !== normalizePurchaseStatus(filters.status)) return false

    if (dateRange) {
      const purchaseDateKey = dateKey(new Date(purchase.date))
      if (purchaseDateKey < dateRange.start || purchaseDateKey > dateRange.end) return false
    }

    if (!search) return true

    const searchableValues = [
      purchase.id,
      purchase.supplier?.name,
      purchase.supplier?.phone,
      purchase.supplier?.company,
      purchase.supplierName,
      purchase.branch?.name,
      purchase.branchId,
      purchase.buyerUserId,
      purchase.buyer?.name,
      purchase.buyer?.firstName,
      purchase.buyer?.lastName,
      purchase.notes,
      purchase.status,
      getPurchaseStatusLabel(purchase.status),
      purchase.paymentMethod,
      purchase.total,
      purchase.subtotal,
      purchase.tax,
      purchase.date,
      ...purchase.items.flatMap((item) => [
        item.id,
        item.productId,
        item.productName,
        item.product?.name,
        item.product?.model,
        item.product?.code,
        item.quantity,
        item.price,
      ]),
    ]

    return searchableValues.some((value) => normalizeSearch(String(value ?? "")).includes(search))
  })
}

export function calculatePurchaseStats(purchases: MobilePurchase[]) {
  return purchases.reduce((stats, purchase) => {
    const status = normalizePurchaseStatus(purchase.status)
    return {
      total: stats.total + 1,
      completed: stats.completed + Number(status === "recibida" || status === "pagada"),
      pending: stats.pending + Number(status === "borrador" || status === "parcial"),
      totalAmount: stats.totalAmount + (Number(purchase.total) || 0),
    }
  }, { total: 0, completed: 0, pending: 0, totalAmount: 0 })
}

export function getPurchaseBranchProduct(product: MobileProduct, branchId: string) {
  return product.branchProducts?.find((branchProduct) => branchProduct.branchId === branchId) ?? null
}

export function getRemainingPurchaseQuantity(quantity: number, receivedQuantity: number): number {
  return Math.max(0, quantity - receivedQuantity)
}

function normalizeSearch(value: string) {
  return value.trim().toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
}

function getDateRange(filter: PurchaseDateFilter, now: Date): { start: string; end: string } | null {
  if (filter === "all") return null

  const [year, month, day] = dateKey(now).split("-").map(Number)
  const today = new Date(Date.UTC(year, month - 1, day))
  const formatKey = (date: Date) => date.toISOString().slice(0, 10)
  let start = new Date(today)
  let end = new Date(today)

  if (filter === "yesterday") {
    start.setUTCDate(start.getUTCDate() - 1)
    end = new Date(start)
  } else if (filter === "thisWeek") {
    const daysSinceMonday = (today.getUTCDay() + 6) % 7
    start.setUTCDate(start.getUTCDate() - daysSinceMonday)
  } else if (filter === "thisMonth") {
    start = new Date(Date.UTC(year, month - 1, 1))
  } else if (filter === "lastMonth") {
    start = new Date(Date.UTC(year, month - 2, 1))
    end = new Date(Date.UTC(year, month - 1, 0))
  } else if (filter === "thisYear") {
    start = new Date(Date.UTC(year, 0, 1))
  }

  return { start: formatKey(start), end: formatKey(end) }
}

function dateKey(value: Date) {
  if (Number.isNaN(value.getTime())) return ""
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/La_Paz" }).format(value)
}