"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiFetchJson } from "@/lib/api-config"
import type { Brand, Branch, Category, Product, Supplier } from "@/lib/types"

export interface InventoryProductsFilters {
  selectedCategoryId?: string
  search?: string
  categoryId?: string
  subcategoryId?: string
  supplierId?: string
  brandId?: string
  branchId?: string
  page?: number
  limit?: number
  grouped?: boolean
  cacheBust?: string
}

export interface InventoryStats {
  total: number
  active: number
  lowStock: number
  inventoryValue: number
  potentialProfit: number
}

export const inventoryKeys = {
  all: ["inventory"] as const,
  products: (filters: InventoryProductsFilters) => [...inventoryKeys.all, "products", filters] as const,
  categories: () => [...inventoryKeys.all, "categories"] as const,
  suppliers: () => [...inventoryKeys.all, "suppliers"] as const,
  branches: () => [...inventoryKeys.all, "branches"] as const,
  brands: () => [...inventoryKeys.all, "brands"] as const,
  stats: (filters: InventoryProductsFilters) => [...inventoryKeys.all, "stats", filters] as const,
}

function buildInventoryFilterParams(filters: InventoryProductsFilters) {
  const params = new URLSearchParams()
  if (filters.search) params.set("search", filters.search)
  const categoryId = filters.selectedCategoryId || filters.categoryId
  if (categoryId && categoryId !== "all") params.set("categoryId", categoryId)
  if (filters.subcategoryId && filters.subcategoryId !== "all") params.set("subcategoryId", filters.subcategoryId)
  if (filters.supplierId && filters.supplierId !== "all") params.set("supplierId", filters.supplierId)
  if (filters.brandId && filters.brandId !== "all") params.set("brandId", filters.brandId)
  if (filters.branchId && filters.branchId !== "all") params.set("branchId", filters.branchId)
  return params
}

export function useInventoryProducts(filters: InventoryProductsFilters) {
  return useQuery({
    queryKey: inventoryKeys.products(filters),
    queryFn: async () => {
      const params = new URLSearchParams()
      
      // Mapeo directo de filtros a parámetros de URL
      if (filters.search) params.append("search", filters.search)
      
      const categoryId = filters.selectedCategoryId || filters.categoryId
      if (categoryId && categoryId !== "all") params.append("categoryId", categoryId)
      
      if (filters.subcategoryId && filters.subcategoryId !== "all") params.append("subcategoryId", filters.subcategoryId)
      if (filters.supplierId && filters.supplierId !== "all") params.append("supplierId", filters.supplierId)
      if (filters.brandId && filters.brandId !== "all") params.append("brandId", filters.brandId)
      if (filters.branchId && filters.branchId !== "all") params.append("branchId", filters.branchId)
      
      if (filters.grouped !== undefined) params.append("grouped", String(filters.grouped))
      
      params.append("page", String(filters.page ?? 1))
      params.append("limit", String(filters.limit ?? 20))
      if (filters.cacheBust) params.append("_", filters.cacheBust)

      const query = params.toString()
      return apiFetchJson<{ data: Product[]; pagination: { totalPages: number } }>(`/api/products?${query}`)
    },
  })
}

export function useInventoryStats(filters: InventoryProductsFilters) {
  return useQuery({
    queryKey: inventoryKeys.stats(filters),
    queryFn: async () => {
      const params = buildInventoryFilterParams(filters)
      return apiFetchJson<InventoryStats>(`/api/products/stats?${params.toString()}`)
    },
  })
}

export function useInventoryCategories() {
  return useQuery({
    queryKey: inventoryKeys.categories(),
    queryFn: async () => apiFetchJson<{ data: Category[]; count: number }>("/api/categories?parentOnly=true"),
    staleTime: 1000 * 60 * 10,
  })
}

export function useInventorySuppliers() {
  return useQuery({
    queryKey: inventoryKeys.suppliers(),
    queryFn: async () => apiFetchJson<Supplier[]>("/api/suppliers"),
    staleTime: 1000 * 60 * 10,
  })
}

export function useInventoryBranches() {
  return useQuery({
    queryKey: inventoryKeys.branches(),
    queryFn: async () => apiFetchJson<Branch[]>("/api/branches"),
    staleTime: 1000 * 60 * 10,
  })
}

export function useInventoryBrands() {
  return useQuery({
    queryKey: inventoryKeys.brands(),
    queryFn: async () => apiFetchJson<{ data: Brand[] }>("/api/brands"),
    staleTime: 1000 * 60 * 10,
  })
}

export function useDeleteProduct() {
  const queryClient = useQueryClient()

  return {
    mutateAsync: async (id: string) => {
      await apiFetchJson(`/api/products/${id}`, { method: "DELETE" })
      toast.success("Producto eliminado correctamente")
      queryClient.invalidateQueries({ queryKey: inventoryKeys.products({}) })
    },
    isPending: false,
  }
}

export function useToggleProductActive() {
  const queryClient = useQueryClient()

  return {
    mutateAsync: async ({ id, active, branchId }: { id: string; active: boolean; branchId?: string | null }) => {
      await apiFetchJson(`/api/products/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ active, ...(branchId ? { branchId } : {}) }),
      })
      toast.success("Producto actualizado")
      queryClient.invalidateQueries({ queryKey: inventoryKeys.products({}) })
    },
    isPending: false,
  }
}

export interface UseInventoryDataResult {
  products: Product[]
  categories: Category[]
  suppliers: Supplier[]
  branches: Branch[]
  brands: Brand[]
  isLoading: boolean
  totalPages: number
  stats: InventoryStats
  refetchProducts: () => Promise<unknown>
  refetchAll: () => Promise<unknown>
  deleteProduct: (id: string) => Promise<void>
  toggleProductActive: (id: string, active: boolean, branchId?: string | null) => Promise<void>
  isDeleting: boolean
  isToggling: boolean
}

export function useInventoryData(filters: InventoryProductsFilters): UseInventoryDataResult {
  const productsQuery = useInventoryProducts(filters)
  const statsQuery = useInventoryStats(filters)
  const categoriesQuery = useInventoryCategories()
  const suppliersQuery = useInventorySuppliers()
  const branchesQuery = useInventoryBranches()
  const brandsQuery = useInventoryBrands()
  const deleteMutation = useDeleteProduct()
  const toggleMutation = useToggleProductActive()

  const totalPages = productsQuery.data?.pagination?.totalPages ?? 1

  return {
    products: productsQuery.data?.data ?? [],
    categories: categoriesQuery.data?.data ?? [],
    suppliers: suppliersQuery.data ?? [],
    branches: branchesQuery.data ?? [],
    brands: brandsQuery.data?.data ?? [],
    isLoading: productsQuery.isLoading || statsQuery.isLoading || categoriesQuery.isLoading,
    totalPages,
    stats: statsQuery.data ?? { total: 0, active: 0, lowStock: 0, inventoryValue: 0, potentialProfit: 0 },
    refetchProducts: productsQuery.refetch,
    refetchAll: async () => {
      await Promise.all([
        productsQuery.refetch(),
        statsQuery.refetch(),
        categoriesQuery.refetch(),
        suppliersQuery.refetch(),
        branchesQuery.refetch(),
        brandsQuery.refetch(),
      ])
    },
    deleteProduct: deleteMutation.mutateAsync,
    toggleProductActive: (id: string, active: boolean, branchId?: string | null) => 
      toggleMutation.mutateAsync({ id, active, branchId }),
    isDeleting: deleteMutation.isPending,
    isToggling: toggleMutation.isPending,
  }
}

export function useInventoryDataWithObject() {
  const productsQuery = useInventoryProducts({})
  const statsQuery = useInventoryStats({})
  const categoriesQuery = useInventoryCategories()
  const suppliersQuery = useInventorySuppliers()
  const branchesQuery = useInventoryBranches()
  const brandsQuery = useInventoryBrands()
  const deleteMutation = useDeleteProduct()
  const toggleMutation = useToggleProductActive()

  return {
    products: productsQuery.data?.data ?? [],
    categories: categoriesQuery.data?.data ?? [],
    suppliers: suppliersQuery.data ?? [],
    branches: branchesQuery.data ?? [],
    brands: brandsQuery.data?.data ?? [],
    isLoading: productsQuery.isLoading || statsQuery.isLoading || categoriesQuery.isLoading,
    totalPages: productsQuery.data?.pagination?.totalPages ?? 1,
    stats: statsQuery.data ?? { total: 0, active: 0, lowStock: 0, inventoryValue: 0, potentialProfit: 0 },
    refetchProducts: productsQuery.refetch,
    refetchAll: async () => {
      await Promise.all([
        productsQuery.refetch(),
        statsQuery.refetch(),
        categoriesQuery.refetch(),
        suppliersQuery.refetch(),
        branchesQuery.refetch(),
        brandsQuery.refetch(),
      ])
    },
    deleteProduct: deleteMutation.mutateAsync,
    toggleProductActive: ({ id, active, branchId }: { id: string; active: boolean; branchId?: string | null }) => 
      toggleMutation.mutateAsync({ id, active, branchId }),
    isDeleting: deleteMutation.isPending,
    isToggling: toggleMutation.isPending,
  }
}
