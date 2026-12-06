"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiFetchJson } from "@/lib/api-config"
import type { Branch, Sale } from "@/lib/types"

export interface SalesFilters {
  search?: string
  status?: string
  paymentMethod?: string
  dateFilter?: string
  startDate?: string
  endDate?: string
  branchId?: string
  installerId?: string
  date?: string
  page?: number
  limit?: number
}

export interface SalesPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type SaleFilters = SalesFilters

export interface DeleteSaleResponse {
  success?: boolean
}

export type UpdateSaleResponse = Sale

export const salesKeys = {
  all: ["sales"] as const,
  lists: () => [...salesKeys.all, "list"] as const,
  list: (filters: SaleFilters) => [...salesKeys.lists(), filters] as const,
  details: () => [...salesKeys.all, "detail"] as const,
  branches: () => [...salesKeys.all, "branches"] as const,
}

export function buildSalesSearchParams(filters: SaleFilters = {}): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.search) params.append("search", filters.search)
  if (filters.status && filters.status !== "all") params.append("status", filters.status)
  if (filters.paymentMethod && filters.paymentMethod !== "all") params.append("paymentMethod", filters.paymentMethod)
  if (filters.dateFilter && filters.dateFilter !== "all") params.append("dateFilter", filters.dateFilter)
  if (filters.startDate) params.append("startDate", filters.startDate)
  if (filters.endDate) params.append("endDate", filters.endDate)
  if (filters.branchId && filters.branchId !== "all") params.append("branchId", filters.branchId)
  if (filters.installerId) params.append("installerId", filters.installerId)
  if (filters.date) params.append("date", filters.date)
  if (filters.page) params.append("page", String(filters.page))
  if (filters.limit) params.append("limit", String(filters.limit))
  return params
}

export async function fetchCompletedSalesForExport(
  filters: Omit<SaleFilters, "status" | "page" | "limit">,
): Promise<Sale[]> {
  const params = buildSalesSearchParams({
    ...filters,
    status: "completada",
  })
  const response = await apiFetchJson<Sale[]>(`/api/sales?${params.toString()}`)
  return Array.isArray(response) ? response : []
}

export function useSales(filters: SaleFilters) {
  return useQuery({
    queryKey: salesKeys.list(filters),
    queryFn: async ({ signal }) => {
      const params = buildSalesSearchParams(filters)
      const query = params.toString()
      const response = await apiFetchJson<Sale[] | { data: Sale[]; pagination: SalesPagination }>(
        `/api/sales${query ? `?${query}` : ""}`,
        { signal },
      )
      // Soporta tanto respuesta array legacy como paginada { data, pagination } (Fase 9)
      if (Array.isArray(response)) return response
      if (response && typeof response === "object" && "data" in response && Array.isArray((response as { data: unknown }).data)) {
        return (response as { data: Sale[] }).data
      }
      return []
    },
  })
}

export function useSalesPaginated(filters: SaleFilters) {
  return useQuery({
    queryKey: [...salesKeys.list(filters), "paginated"] as const,
    queryFn: async ({ signal }) => {
      const params = buildSalesSearchParams({ ...filters, page: filters.page ?? 1, limit: filters.limit ?? 20 })
      const query = params.toString()
      const response = await apiFetchJson<{ data: Sale[]; pagination: SalesPagination }>(
        `/api/sales${query ? `?${query}` : ""}`,
        { signal },
      )
      if (Array.isArray(response)) {
        return { data: response as Sale[], pagination: { page: 1, limit: response.length, total: response.length, totalPages: 1 } }
      }
      return response
    },
  })
}

export interface SalesStats {
  totalSales: number
  completedSales: number
  pendingSales: number
  cancelledSales: number
  totalSold: number
  totalCompleted: number
  totalCancelled: number
}

export function useSalesStats(filters: Omit<SaleFilters, "page" | "limit">) {
  return useQuery({
    queryKey: [...salesKeys.lists(), "stats", filters] as const,
    queryFn: async ({ signal }) => {
      const params = buildSalesSearchParams(filters as SaleFilters)
      const query = params.toString()
      return apiFetchJson<SalesStats>(`/api/sales/stats${query ? `?${query}` : ""}`, { signal })
    },
  })
}

export function useSalesBranches() {
  return useQuery({
    queryKey: salesKeys.branches(),
    queryFn: async () => {
      const response = await apiFetchJson<Branch[]>("/api/branches?type=branch")
      return Array.isArray(response) ? response : []
    },
    staleTime: 1000 * 60 * 10,
  })
}

export function useDeleteSale() {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: async (id: string) => {
      return apiFetchJson<DeleteSaleResponse>(`/api/sales/${id}`, {
        method: "DELETE",
      })
    },
    onSuccess: () => {
      toast.success("Venta eliminada correctamente")
      queryClient.invalidateQueries({ queryKey: salesKeys.lists() })
      // Fase 13: invalidar también caja, inventario, dashboard
      queryClient.invalidateQueries({ queryKey: ["cash"] })
      queryClient.invalidateQueries({ queryKey: ["inventory"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Error al eliminar la venta"
      toast.error(msg)
    },
  })

  return {
    mutateAsync: mutation.mutateAsync,
    isPending: mutation.isPending,
  }
}

export function useCancelSale() {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: async ({ id, refundMethod }: { id: string; refundMethod?: string | null }) => {
      return apiFetchJson<UpdateSaleResponse>(`/api/sales/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "cancelada", refundMethod: refundMethod ?? "efectivo" }),
      })
    },
    onSuccess: () => {
      toast.success("Venta anulada correctamente. Stock devuelto y registrado en caja.")
      queryClient.invalidateQueries({ queryKey: salesKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ["cash"] })
      queryClient.invalidateQueries({ queryKey: ["inventory"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
    onError: (error: unknown) => {
      const msg = error instanceof Error ? error.message : "Error al anular la venta"
      toast.error(msg)
    },
  })

  return {
    // Mantener compatibilidad con llamada anterior: cancelSale(id, refundMethod)
    mutateAsync: async (id: string, refundMethod?: string | null) => {
      return mutation.mutateAsync({ id, refundMethod })
    },
    isPending: mutation.isPending,
  }
}

export interface UseSalesDataResult {
  sales: Sale[]
  branches: Branch[]
  isLoading: boolean
  refetchSales: () => Promise<unknown>
  deleteSale: (id: string) => Promise<DeleteSaleResponse>
  cancelSale: (id: string) => Promise<UpdateSaleResponse>
  isDeleting: boolean
  isCancelling: boolean
}

export function useSalesData(filters: SaleFilters): UseSalesDataResult {
  const salesQuery = useSales(filters)
  const branchesQuery = useSalesBranches()
  const deleteMutation = useDeleteSale()
  const cancelMutation = useCancelSale()

  return {
    sales: salesQuery.data ?? [],
    branches: branchesQuery.data ?? [],
    isLoading: salesQuery.isLoading || branchesQuery.isLoading,
    refetchSales: salesQuery.refetch,
    deleteSale: deleteMutation.mutateAsync,
    cancelSale: cancelMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    isCancelling: cancelMutation.isPending,
  }
}
