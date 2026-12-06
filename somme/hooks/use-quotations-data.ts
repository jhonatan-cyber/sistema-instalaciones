"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiFetchJson } from "@/lib/api-config"
import type { Branch, Quotation } from "@/lib/types"

export interface QuotationsFilters {
  search?: string
  status?: string
  dateFilter?: string
  branchId?: string
}

export interface DeleteQuotationResponse {
  success?: boolean
}

export const quotationsKeys = {
  all: ["quotations"] as const,
  lists: () => [...quotationsKeys.all, "list"] as const,
  list: (filters: QuotationsFilters) => [...quotationsKeys.lists(), filters] as const,
  branches: () => [...quotationsKeys.all, "branches"] as const,
}

function buildQuotationsSearchParams(filters: QuotationsFilters = {}): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.search) params.append("search", filters.search)
  if (filters.status && filters.status !== "all") params.append("status", filters.status)
  if (filters.dateFilter && filters.dateFilter !== "all") params.append("dateFilter", filters.dateFilter)
  if (filters.branchId && filters.branchId !== "all") params.append("branchId", filters.branchId)
  return params
}

export function useQuotations(filters: QuotationsFilters) {
  return useQuery({
    queryKey: quotationsKeys.list(filters),
    queryFn: async () => {
      const params = buildQuotationsSearchParams(filters)
      const query = params.toString()
      const response = await apiFetchJson<Quotation[]>(`/api/quotations${query ? `?${query}` : ""}`)
      return Array.isArray(response) ? response : []
    },
  })
}

export function useQuotationBranches() {
  return useQuery({
    queryKey: quotationsKeys.branches(),
    queryFn: async () => {
      const response = await apiFetchJson<Branch[]>("/api/branches?type=branch")
      return Array.isArray(response) ? response : []
    },
    staleTime: 1000 * 60 * 10,
  })
}

export function useDeleteQuotation() {
  const queryClient = useQueryClient()

  return {
    mutateAsync: async (id: string) => {
      const result = await apiFetchJson<DeleteQuotationResponse>(`/api/quotations/${id}`, {
        method: "DELETE",
      })
      toast.success("Cotización eliminada correctamente")
      queryClient.invalidateQueries({ queryKey: quotationsKeys.lists() })
      return result
    },
    isPending: false,
  }
}

export interface UseQuotationsDataResult {
  quotations: Quotation[]
  branches: Branch[]
  isLoading: boolean
  refetchQuotations: () => Promise<unknown>
  deleteQuotation: (id: string) => Promise<DeleteQuotationResponse>
  isDeleting: boolean
}

export function useQuotationsData(
  filters: QuotationsFilters,
): UseQuotationsDataResult {
  const quotationsQuery = useQuotations(filters)
  const branchesQuery = useQuotationBranches()
  const deleteMutation = useDeleteQuotation()

  return {
    quotations: quotationsQuery.data ?? [],
    branches: branchesQuery.data ?? [],
    isLoading: quotationsQuery.isLoading || branchesQuery.isLoading,
    refetchQuotations: quotationsQuery.refetch,
    deleteQuotation: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  }
}