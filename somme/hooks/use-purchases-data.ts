"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiFetchJson } from "@/lib/api-config"
import type { Purchase } from "@/lib/types"

export interface PurchasesFilters {
  search?: string
  status?: string
  date?: string
  dateFilter?: string
  branchId?: string
}

export interface DeletePurchaseResponse {
  success?: boolean
  cashRecordUpdated?: boolean
}

export const purchasesKeys = {
  all: ["purchases"] as const,
  lists: () => [...purchasesKeys.all, "list"] as const,
  list: (filters: PurchasesFilters) => [...purchasesKeys.lists(), filters] as const,
}

function buildPurchasesSearchParams(filters: PurchasesFilters = {}): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.search) params.append("search", filters.search)
  if (filters.status && filters.status !== "all") params.append("status", filters.status)
  if (filters.date && filters.date !== "all") params.append("date", filters.date)
  if (filters.dateFilter && filters.dateFilter !== "all") params.append("dateFilter", filters.dateFilter)
  if (filters.branchId && filters.branchId !== "all") params.append("branchId", filters.branchId)
  return params
}

export function usePurchases(filters: PurchasesFilters) {
  return useQuery({
    queryKey: purchasesKeys.list(filters),
    queryFn: async () => {
      const params = buildPurchasesSearchParams(filters)
      const query = params.toString()
      const response = await apiFetchJson<Purchase[]>(`/api/purchases${query ? `?${query}` : ""}`)
      return Array.isArray(response) ? response : []
    },
  })
}

export function useDeletePurchase() {
  const queryClient = useQueryClient()

  return {
    mutateAsync: async (id: string) => {
      const result = await apiFetchJson<DeletePurchaseResponse>(`/api/purchases/${id}`, {
        method: "DELETE",
      })
      const cashMessage = result.cashRecordUpdated
        ? " y ajustado en caja"
        : " (sin caja abierta en esta sucursal)"
      toast.success(`Compra eliminada correctamente${cashMessage}`)
      queryClient.invalidateQueries({ queryKey: purchasesKeys.lists() })
      return result
    },
    isPending: false,
  }
}

export interface UsePurchasesDataResult {
  purchases: Purchase[]
  isLoading: boolean
  refetchPurchases: () => Promise<unknown>
  deletePurchase: (id: string) => Promise<DeletePurchaseResponse>
  isDeleting: boolean
}

export function usePurchasesData(
  filters: PurchasesFilters,
): UsePurchasesDataResult {
  const purchasesQuery = usePurchases(filters)
  const deleteMutation = useDeletePurchase()

  return {
    purchases: purchasesQuery.data ?? [],
    isLoading: purchasesQuery.isLoading,
    refetchPurchases: purchasesQuery.refetch,
    deletePurchase: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  }
}