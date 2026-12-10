"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import type { Branch, CashRecord } from "@/lib/types"
import { apiFetchJson } from "@/lib/api-config"

export interface CashRecordsFilters {
  search?: string
  branchId?: string
  selectedDates?: Date[]
  status?: string
  month?: string
}

export const cashKeys = {
  all: ["cash"] as const,
  lists: () => [...cashKeys.all, "list"] as const,
  list: (filters: CashRecordsFilters) => [...cashKeys.lists(), filters] as const,
  branches: () => [...cashKeys.all, "branches"] as const,
}

export function useCashRecords(filters: CashRecordsFilters) {
  return useQuery({
    queryKey: cashKeys.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters.search) params.append("search", filters.search)
      if (filters.branchId && filters.branchId !== "all") params.append("branchId", filters.branchId)
      if (filters.status && filters.status !== "all") params.append("status", filters.status)
      if (filters.month && filters.month !== "all") params.append("month", filters.month)
      const query = params.toString()
      const response = await apiFetchJson<CashRecord[]>(`/api/cash-records${query ? `?${query}` : ""}`)
      return Array.isArray(response) ? response : []
    },
  })
}

export function useCashBranches() {
  return useQuery({
    queryKey: cashKeys.branches(),
    queryFn: async () => {
      const response = await apiFetchJson<Branch[]>("/api/branches")
      return Array.isArray(response) ? response : []
    },
    staleTime: 1000 * 60 * 10,
  })
}

export function useDeleteCashRecord() {
  const queryClient = useQueryClient()

  return {
    mutateAsync: async (id: string) => {
      const response = await apiFetchJson(`/api/cash-records/${id}`, {
        method: "DELETE",
      })
      if (!response) {
        throw new Error("Error al eliminar registro")
      }
      toast.success("Registro eliminado correctamente")
      queryClient.invalidateQueries({ queryKey: cashKeys.lists() })
    },
    isPending: false,
  }
}

export interface UseCashRecordsDataResult {
  cashRecords: CashRecord[]
  activeBranches: Branch[]
  isLoading: boolean
  refetchCashRecords: () => Promise<unknown>
  deleteCashRecord: (id: string) => Promise<void>
  isDeleting: boolean
}

export function useCashRecordsData(
  filters: CashRecordsFilters,
): UseCashRecordsDataResult {
  const cashRecordsQuery = useCashRecords(filters)
  const branchesQuery = useCashBranches()
  const deleteMutation = useDeleteCashRecord()

  return {
    cashRecords: cashRecordsQuery.data ?? [],
    activeBranches: branchesQuery.data ?? [],
    isLoading: cashRecordsQuery.isLoading || branchesQuery.isLoading,
    refetchCashRecords: async () => {
      const result = await cashRecordsQuery.refetch()
      return result.data ?? []
    },
    deleteCashRecord: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  }
}