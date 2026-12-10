import { apiRequest } from "./api-client"
import type {
  MobileCashClosurePreview,
  MobileCashRecord,
  MobileCashSale,
  MobileCashWithdrawal,
  MobileCashWithdrawalInput,
  MobileExpense,
  MobileExpenseInput,
  OpenCashRecordResponse,
} from "../types/mobile"

function authorizationHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export function getCashRecords(
  token: string,
  branchId: string | null,
  options: {
    month?: string
    status?: "open" | "closed"
    search?: string
    startDate?: string
    endDate?: string
  } = {},
): Promise<MobileCashRecord[]> {
  const query = new URLSearchParams()
  if (branchId) query.set("branchId", branchId)
  if (options.month) query.set("month", options.month)
  if (options.status) query.set("status", options.status)
  if (options.search?.trim()) query.set("search", options.search.trim())
  if (options.startDate) query.set("startDate", options.startDate)
  if (options.endDate) query.set("endDate", options.endDate)

  return apiRequest(`/api/mobile/v1/cash-records?${query.toString()}`, {
    headers: authorizationHeaders(token),
  })
}

export function getCashRecordSales(
  token: string,
  cashRecordId: string,
): Promise<MobileCashSale[]> {
  return apiRequest(
    `/api/mobile/v1/cash-records/${encodeURIComponent(cashRecordId)}/sales`,
    {
      headers: authorizationHeaders(token),
    },
  )
}

export function getOpenCashRecord(
  token: string,
  branchId: string,
): Promise<OpenCashRecordResponse> {
  return apiRequest(
    `/api/mobile/v1/cash-records/open?branchId=${encodeURIComponent(branchId)}`,
    { headers: authorizationHeaders(token) },
  )
}

export function openCashRecord(
  token: string,
  branchId: string,
  openingBalance: number,
  notes?: string,
): Promise<MobileCashRecord> {
  return apiRequest("/api/mobile/v1/cash-records", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      branchId,
      openingBalance,
      ...(notes?.trim() ? { notes: notes.trim() } : {}),
    }),
  })
}

export function closeCashRecord(
  token: string,
  cashRecordId: string,
  finalCashCount: number,
): Promise<MobileCashRecord> {
  return apiRequest(
    `/api/mobile/v1/cash-records/${encodeURIComponent(cashRecordId)}/close`,
    {
      method: "POST",
      headers: {
        ...authorizationHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ finalCashCount }),
    },
  )
}

export function getCashClosurePreview(
  token: string,
  cashRecordId: string,
): Promise<MobileCashClosurePreview> {
  return apiRequest(
    `/api/mobile/v1/cash-records/${encodeURIComponent(cashRecordId)}/close`,
    {
      headers: authorizationHeaders(token),
    },
  )
}

export function createCashWithdrawal(
  token: string,
  cashRecordId: string,
  input: MobileCashWithdrawalInput,
): Promise<MobileCashWithdrawal> {
  return apiRequest(
    `/api/mobile/v1/cash-records/${encodeURIComponent(cashRecordId)}/withdrawals`,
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

export function getExpenses(
  token: string,
  branchId?: string | null,
  options: {
    search?: string
    category?: string
    date?: string
    dateFrom?: string
    dateTo?: string
    dateFilter?: string
  } = {},
): Promise<MobileExpense[]> {
  const query = new URLSearchParams()
  if (branchId) query.set("branchId", branchId)
  if (options.search?.trim()) query.set("search", options.search.trim())
  if (options.category && options.category !== "all")
    query.set("category", options.category)
  if (options.date) query.set("date", options.date)
  if (options.dateFrom) query.set("dateFrom", options.dateFrom)
  if (options.dateTo) query.set("dateTo", options.dateTo)
  if (options.dateFilter && options.dateFilter !== "all")
    query.set("dateFilter", options.dateFilter)
  const queryString = query.toString()

  return apiRequest(
    `/api/mobile/v1/expenses${queryString ? `?${queryString}` : ""}`,
    {
      headers: authorizationHeaders(token),
    },
  )
}

export function getExpenseCategories(token: string): Promise<string[]> {
  return apiRequest("/api/expenses/categories", {
    headers: authorizationHeaders(token),
  })
}

export function createExpense(
  token: string,
  input: MobileExpenseInput,
): Promise<MobileExpense> {
  return apiRequest("/api/mobile/v1/expenses", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updateExpense(
  token: string,
  expenseId: string,
  input: MobileExpenseInput,
): Promise<MobileExpense> {
  return apiRequest(`/api/expenses/${encodeURIComponent(expenseId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function deleteExpense(
  token: string,
  expenseId: string,
): Promise<unknown> {
  return apiRequest(`/api/expenses/${encodeURIComponent(expenseId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}
