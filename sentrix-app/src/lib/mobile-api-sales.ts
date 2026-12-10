import { apiRequest } from "./api-client"
import type {
  MobileQuotation,
  MobileQuotationInput,
  MobileQuotationStatus,
  MobileSale,
  MobileSaleDetail,
  MobileSaleRefund,
  MobileSalesPage,
  MobileSalesStats,
} from "../types/mobile"

function authorizationHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export function getSales(
  token: string,
  options: {
    search?: string
    status?: string
    paymentMethod?: string
    dateFilter?: string
    startDate?: string
    endDate?: string
    branchId?: string
    page?: number
    limit?: number
  } = {},
): Promise<MobileSalesPage> {
  const query = new URLSearchParams({
    page: String(options.page ?? 1),
    limit: String(options.limit ?? 30),
  })
  appendSalesFilters(query, options)
  return apiRequest(`/api/mobile/v1/sales?${query.toString()}`, {
    headers: authorizationHeaders(token),
  })
}

export function getSalesStats(
  token: string,
  options: {
    search?: string
    status?: string
    paymentMethod?: string
    dateFilter?: string
    startDate?: string
    endDate?: string
    branchId?: string
  } = {},
): Promise<MobileSalesStats> {
  const query = new URLSearchParams()
  appendSalesFilters(query, options)
  const queryString = query.toString()
  return apiRequest(`/api/sales/stats${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

function appendSalesFilters(
  query: URLSearchParams,
  options: {
    search?: string
    status?: string
    paymentMethod?: string
    dateFilter?: string
    startDate?: string
    endDate?: string
    branchId?: string
  },
) {
  const search = options.search?.trim()
  if (search) query.set("search", search)
  if (options.status && options.status !== "all")
    query.set("status", options.status)
  if (options.paymentMethod && options.paymentMethod !== "all")
    query.set("paymentMethod", options.paymentMethod)
  if (options.dateFilter && options.dateFilter !== "all")
    query.set("dateFilter", options.dateFilter)
  if (options.startDate) query.set("startDate", options.startDate)
  if (options.endDate) query.set("endDate", options.endDate)
  if (options.branchId && options.branchId !== "all")
    query.set("branchId", options.branchId)
}

export function getSaleDetail(
  token: string,
  saleId: string,
): Promise<MobileSaleDetail> {
  return apiRequest(`/api/mobile/v1/sales/${encodeURIComponent(saleId)}`, {
    headers: authorizationHeaders(token),
  })
}

export function getSaleRefunds(
  token: string,
  saleId: string,
): Promise<MobileSaleRefund[]> {
  return apiRequest(
    `/api/mobile/v1/sales/${encodeURIComponent(saleId)}/refunds`,
    {
      headers: authorizationHeaders(token),
    },
  )
}

export function updateSale(
  token: string,
  saleId: string,
  input: {
    branchId: string
    clientId?: string | null
    clientName: string
    items: {
      productId: string
      quantity: number
      price: number
      subtotal: number
      priceType?: "installer" | "customer" | "custom" | null
      serialNumbers?: string[]
    }[]
    subtotal: number
    tax: number
    discount: number
    total: number
    paymentMethod: string
    payments?: { method: string; amount: number }[] | null
    notes?: string | null
    date?: string
  },
): Promise<MobileSaleDetail> {
  return apiRequest(`/api/mobile/v1/sales/${encodeURIComponent(saleId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function cancelSale(
  token: string,
  saleId: string,
  input: { cancelReason?: string; refundMethod?: string },
): Promise<MobileSaleDetail> {
  return apiRequest(`/api/mobile/v1/sales/${encodeURIComponent(saleId)}`, {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status: "cancelada", ...input }),
  })
}

export function refundSale(
  token: string,
  saleId: string,
  input: {
    amount: number
    reason: string
    items: { productId: string; quantity: number }[]
    idempotencyKey: string
  },
): Promise<{ success: boolean }> {
  return apiRequest(
    `/api/mobile/v1/sales/${encodeURIComponent(saleId)}/refunds`,
    {
      method: "POST",
      headers: {
        ...authorizationHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  )
}

export function createSale(
  token: string,
  input: {
    branchId: string
    clientId?: string | null
    clientName: string
    date: string
    items: {
      productId: string
      quantity: number
      price: number
      priceType: "customer"
    }[]
    paymentMethod: string
    payments: { method: string; amount: number }[]
    subtotal: number
    tax: number
    discount: number
    total: number
    quotationId?: string
  },
): Promise<MobileSale> {
  return apiRequest("/api/mobile/v1/sales", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function getQuotations(
  token: string,
  options: { search?: string; status?: string; dateFilter?: string } = {},
): Promise<MobileQuotation[]> {
  const query = new URLSearchParams()
  if (options.search?.trim()) query.set("search", options.search.trim())
  if (options.status && options.status !== "all")
    query.set("status", options.status)
  if (options.dateFilter && options.dateFilter !== "all")
    query.set("dateFilter", options.dateFilter)
  const queryString = query.toString()

  return apiRequest(`/api/quotations${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

export function createQuotation(
  token: string,
  input: MobileQuotationInput,
): Promise<MobileQuotation> {
  return apiRequest("/api/quotations", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updateQuotation(
  token: string,
  quotationId: string,
  input: MobileQuotationInput,
): Promise<MobileQuotation> {
  return apiRequest(`/api/quotations/${encodeURIComponent(quotationId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function setQuotationStatus(
  token: string,
  quotationId: string,
  status: MobileQuotationStatus,
): Promise<MobileQuotation> {
  return apiRequest(`/api/quotations/${encodeURIComponent(quotationId)}`, {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  })
}

export function deleteQuotation(
  token: string,
  quotationId: string,
): Promise<{ success: boolean }> {
  return apiRequest(`/api/quotations/${encodeURIComponent(quotationId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}
