"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiFetchJson } from "@/lib/api-config"
import type { Expense } from "@/lib/types"

export interface ExpensesFilters {
  search?: string
  category?: string
  dateFilter?: string
  date?: string
  branchId?: string
}

export interface DeleteExpenseResponse {
  cashRecordUpdated?: boolean
}

export const expensesKeys = {
  all: ["expenses"] as const,
  lists: () => [...expensesKeys.all, "list"] as const,
  list: (filters: ExpensesFilters) => [...expensesKeys.lists(), filters] as const,
  categories: () => [...expensesKeys.all, "categories"] as const,
}

function buildExpensesSearchParams(filters: ExpensesFilters = {}): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.search) params.append("search", filters.search)
  if (filters.category && filters.category !== "all") params.append("category", filters.category)
  if (filters.dateFilter && filters.dateFilter !== "all") params.append("dateFilter", filters.dateFilter)
  if (filters.date) params.append("date", filters.date)
  if (filters.branchId && filters.branchId !== "all") params.append("branchId", filters.branchId)
  return params
}

export function useExpenses(filters: ExpensesFilters) {
  return useQuery({
    queryKey: expensesKeys.list(filters),
    queryFn: async () => {
      const params = buildExpensesSearchParams(filters)
      const query = params.toString()
      const response = await apiFetchJson<Expense[]>(`/api/expenses${query ? `?${query}` : ""}`)
      return Array.isArray(response) ? response : []
    },
  })
}

export function useExpenseCategories() {
  return useQuery({
    queryKey: expensesKeys.categories(),
    queryFn: async () => {
      const response = await apiFetchJson<string[]>("/api/expenses/categories")
      return Array.isArray(response) ? response : []
    },
    staleTime: 1000 * 60 * 10,
  })
}

export function useDeleteExpense() {
  const queryClient = useQueryClient()

  return {
    mutateAsync: async (id: string) => {
      const result = await apiFetchJson<DeleteExpenseResponse>(`/api/expenses/${id}`, {
        method: "DELETE",
      })
      const cashMessage = result.cashRecordUpdated
        ? " y ajustado en caja"
        : " (sin caja abierta en esta sucursal)"
      toast.success(`Gasto eliminado correctamente${cashMessage}`)
      queryClient.invalidateQueries({ queryKey: expensesKeys.lists() })
      return result
    },
    isPending: false,
  }
}

export interface UseExpensesDataResult {
  expenses: Expense[]
  categories: string[]
  isLoading: boolean
  refetchExpenses: () => Promise<unknown>
  deleteExpense: (id: string) => Promise<DeleteExpenseResponse>
  isDeleting: boolean
}

export function useExpensesData(filters: ExpensesFilters): UseExpensesDataResult {
  const expensesQuery = useExpenses(filters)
  const categoriesQuery = useExpenseCategories()
  const deleteMutation = useDeleteExpense()

  return {
    expenses: expensesQuery.data ?? [],
    categories: categoriesQuery.data ?? [],
    isLoading: expensesQuery.isLoading || categoriesQuery.isLoading,
    refetchExpenses: expensesQuery.refetch,
    deleteExpense: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  }
}