"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiFetchJson } from "@/lib/api-config"
import type { CashRecord, Expense, Purchase } from "@/lib/types"

export interface CashRecordSale {
  id: string
  date: string
  total: number
  paymentMethod: string
  payments?: Array<{ method: string; amount: number }> | null
  status: string
  clientId?: string | null
  clientName?: string
  sellerUserId: string
  sellerName?: string
  cashRecordId?: string | null
}

export interface CashCloseDiscrepancy {
  type: string
  amount: number
  description: string
}

export interface CashCloseReconciliation {
  salesCount: number
  cancelledCount: number
  expensesCount: number
  purchasesCount: number
  paymentTotals: Record<string, number>
  paymentCounts: Record<string, number>
  totalIncome: number
  totalExpenses: number
  totalPurchases: number
  totalCancelled: number
  totalOutgoing: number
  expectedCash: number
  expectedBalance: number
  finalCashCount: number
  cashDiscrepancy: number
  absoluteCashDiscrepancy: number
  hasCashDiscrepancy: boolean
  totalDiscrepancy: number
  discrepancies: CashCloseDiscrepancy[]
}

function getCashRecordDateRange(record: CashRecord | null) {
  if (!record?.date) {
    return null
  }

  const date = record.date instanceof Date ? record.date : new Date(record.date)
  if (Number.isNaN(date.getTime())) return null

  const end = record.closedAt ? new Date(record.closedAt) : new Date()
  return {
    from: date.toISOString().slice(0, 10),
    to: (Number.isNaN(end.getTime()) ? new Date() : end).toISOString().slice(0, 10),
  }
}

export const cashDetailKeys = {
  all: ["cash-details"] as const,
  sales: (cashRecordId: string) => [...cashDetailKeys.all, cashRecordId, "sales"] as const,
  expenses: (branchId: string, from: string, to: string) =>
    [...cashDetailKeys.all, branchId, from, to, "expenses"] as const,
  purchases: (branchId: string, from: string, to: string) =>
    [...cashDetailKeys.all, branchId, from, to, "purchases"] as const,
  reconciliation: (cashRecordId: string, finalCashCount: number) =>
    [...cashDetailKeys.all, cashRecordId, "reconciliation", finalCashCount] as const,
}

export function useCashRecordDetails(
  record: CashRecord | null,
  open: boolean,
  finalCashCount = 0,
) {
  const queryClient = useQueryClient()
  const recordRange = getCashRecordDateRange(record)
  const recordId = record?.id ?? null
  const branchId = record?.branchId ?? null
  const isEnabled = open && !!recordId
  const canLoadRangeData = isEnabled && !!recordRange

  const salesQuery = useQuery({
    queryKey: cashDetailKeys.sales(recordId ?? "none"),
    queryFn: async () => {
      const response = await apiFetchJson<CashRecordSale[]>(`/api/cash-records/${recordId}/sales`)
      return response
    },
    enabled: isEnabled,
    refetchInterval: open ? 1000 : false,
  })

  const expensesQuery = useQuery({
    queryKey: cashDetailKeys.expenses(
      branchId ?? "none",
      recordRange?.from ?? "none",
      recordRange?.to ?? "none",
    ),
    queryFn: async () => {
      const params = new URLSearchParams({
        dateFrom: recordRange?.from ?? "",
        dateTo: recordRange?.to ?? "",
      })
      if (branchId) params.set("branchId", branchId)
      const response = await apiFetchJson<Expense[]>(`/api/expenses?${params.toString()}`)
      return response
    },
    enabled: canLoadRangeData,
    refetchInterval: open ? 1000 : false,
  })

  const purchasesQuery = useQuery({
    queryKey: cashDetailKeys.purchases(
      branchId ?? "none",
      recordRange?.from ?? "none",
      recordRange?.to ?? "none",
    ),
    queryFn: async () => {
      const params = new URLSearchParams({
        dateFrom: recordRange?.from ?? "",
        dateTo: recordRange?.to ?? "",
      })
      if (branchId) params.set("branchId", branchId)
      const response = await apiFetchJson<Purchase[]>(`/api/purchases?${params.toString()}`)
      return response
    },
    enabled: canLoadRangeData,
    refetchInterval: open ? 1000 : false,
  })

  const reconciliationQuery = useQuery({
    queryKey: cashDetailKeys.reconciliation(recordId ?? "none", finalCashCount),
    queryFn: () => {
      const params = new URLSearchParams({ finalCashCount: String(finalCashCount) })
      return apiFetchJson<CashCloseReconciliation>(
        `/api/cash-records/${recordId}/close?${params.toString()}`,
      )
    },
    enabled: isEnabled,
    refetchInterval: open ? 1000 : false,
  })

  const updateMutation = useMutation({
    mutationFn: async (date: string) => {
      return apiFetchJson<CashRecord>(`/api/cash-records/${recordId}`, {
        method: "PUT",
        body: JSON.stringify({ date }),
      })
    },
    onSuccess: () => {
      if (recordId) {
        queryClient.invalidateQueries({ queryKey: cashDetailKeys.sales(recordId) })
      }

      queryClient.invalidateQueries({ queryKey: ["cash", "list"] })
    },
  })

  const closeMutation = useMutation({
    mutationFn: async (input: {
      finalCashCount: number
      notes?: string
      discrepancies?: CashCloseDiscrepancy[]
    }) => {
      return apiFetchJson(`/api/cash-records/${recordId}/close`, {
        method: "POST",
        body: JSON.stringify(input),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cash"] })

      if (recordId) {
        queryClient.invalidateQueries({ queryKey: cashDetailKeys.sales(recordId) })
      }
    },
  })

  const sales = salesQuery.data ?? []
  const expenses = expensesQuery.data ?? []
  const purchases = (purchasesQuery.data ?? []).filter(
    (purchase) => purchase.status !== "cancelada",
  )

  return {
    sales,
    expenses: expenses as Expense[],
    purchases: purchases as Purchase[],
    reconciliation: reconciliationQuery.data ?? null,
    isLoading:
      salesQuery.isLoading ||
      expensesQuery.isLoading ||
      purchasesQuery.isLoading ||
      reconciliationQuery.isLoading,
    isUpdating: updateMutation.isPending,
    isClosing: closeMutation.isPending,
    updateCashRecordDate: async (date: string) => updateMutation.mutateAsync(date),
    closeCashRecord: async (input: {
      finalCashCount: number
      notes?: string
      discrepancies?: CashCloseDiscrepancy[]
    }) => closeMutation.mutateAsync(input),
    downloadReport: async () => {
      if (!recordId) {
        throw new Error("Registro de caja no encontrado")
      }

      const response = await fetch(`/api/cash-records/${recordId}/report`)
      return response.blob()
    },
  }
}
