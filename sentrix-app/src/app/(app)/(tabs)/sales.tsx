import { useCallback, useEffect, useState } from "react"
import { useAuth } from "../../../auth/auth-provider"
import { SalesView } from "../../../features/sales/sales-view"
import { MobileApiError } from "../../../lib/api-client"
import { getBranches, getSales, getSalesStats } from "../../../lib/mobile-api"
import { filterSalesByPaymentMethod, getSalesRequestFilters, type SalesFilters } from "../../../features/sales/sales-view-model"
import type { MobileBranch, MobileSale, MobileSalesStats } from "../../../types/mobile"

const initialFilters: SalesFilters = {
  search: "",
  status: "all",
  paymentMethod: "all",
  dateFilter: "all",
  startDate: null,
  endDate: null,
  branchId: "all",
  limit: 10,
}

export default function SalesScreen() {
  const { token } = useAuth()
  const [filters, setFilters] = useState(initialFilters)
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [sales, setSales] = useState<MobileSale[]>([])
  const [branches, setBranches] = useState<MobileBranch[]>([])
  const [stats, setStats] = useState<MobileSalesStats | null>(null)
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMoreSales, setHasMoreSales] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestFilters = getSalesRequestFilters({ ...filters, search: debouncedSearch })
  const {
    search: requestSearch,
    status: requestStatus,
    dateFilter: requestDateFilter,
    startDate: requestStartDate,
    endDate: requestEndDate,
    branchId: requestBranchId,
    limit: requestLimit,
  } = requestFilters

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(filters.search), 300)
    return () => clearTimeout(timeout)
  }, [filters.search])

  useEffect(() => {
    if (!token) return
    let active = true

    getBranches(token)
      .then((result) => {
        if (active) setBranches(result.filter((branch) => branch.active !== false && branch.type !== "warehouse"))
      })
      .catch(() => {
        if (active) setBranches([])
      })

    return () => {
      active = false
    }
  }, [token])

  const reload = useCallback(() => {
    setIsRefreshing(true)
    setIsLoadingStats(true)
    setError(null)
    setPage(1)
    setRefreshVersion((version) => version + 1)
  }, [])

  const loadMore = useCallback(() => {
    if (!hasMoreSales || isLoadingMore || isLoading || isRefreshing) return
    setIsLoadingMore(true)
    setPage((current) => current + 1)
  }, [hasMoreSales, isLoadingMore, isLoading, isRefreshing])

  const updateFilters = useCallback((updates: Partial<SalesFilters>) => {
    setSales([])
    setHasMoreSales(false)
    setError(null)
    setIsLoading(true)
    setIsLoadingStats(true)
    setPage(1)
    setFilters((current) => ({ ...current, ...updates }))
  }, [])

  useEffect(() => {
    if (!token) return
    let active = true

    getSalesStats(token, {
      search: requestSearch,
      status: requestStatus,
      paymentMethod: filters.paymentMethod,
      dateFilter: requestDateFilter,
      startDate: requestStartDate,
      endDate: requestEndDate,
      branchId: requestBranchId,
    })
      .then((result) => {
        if (active) setStats(result)
      })
      .catch(() => {
        if (active) setStats(null)
      })
      .finally(() => {
        if (active) setIsLoadingStats(false)
      })

    return () => {
      active = false
    }
  }, [
    filters.paymentMethod,
    refreshVersion,
    requestBranchId,
    requestDateFilter,
    requestEndDate,
    requestSearch,
    requestStartDate,
    requestStatus,
    token,
  ])

  useEffect(() => {
    if (!token) return
    let active = true

    getSales(token, {
      search: requestSearch,
      status: requestStatus,
      paymentMethod: filters.paymentMethod,
      dateFilter: requestDateFilter,
      startDate: requestStartDate,
      endDate: requestEndDate,
      branchId: requestBranchId,
      limit: requestLimit,
      page,
    })
      .then((result) => {
        if (active) {
          const filteredSales = filterSalesByPaymentMethod(result.data, filters.paymentMethod)
          setSales((current) => page === 1
            ? filteredSales
            : [...current, ...filteredSales.filter((sale) => !current.some((item) => item.id === sale.id))])
          setHasMoreSales(result.pagination.page < result.pagination.totalPages)
          setError(null)
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof MobileApiError ? loadError.message : "No se pudieron cargar las ventas.")
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
          setIsRefreshing(false)
          setIsLoadingMore(false)
        }
      })

    return () => {
      active = false
    }
  }, [
    filters.paymentMethod,
    page,
    refreshVersion,
    requestBranchId,
    requestDateFilter,
    requestEndDate,
    requestLimit,
    requestSearch,
    requestStartDate,
    requestStatus,
    token,
  ])

  return (
    <SalesView
      branches={branches}
      error={error}
      filters={filters}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      isRefreshing={isRefreshing}
      isLoadingStats={isLoadingStats}
      hasMoreSales={hasMoreSales}
      onLoadMore={loadMore}
      onReload={reload}
      onSearchChange={(search) => updateFilters({ search })}
      onFiltersChange={updateFilters}
      sales={sales}
      stats={stats}
    />
  )
}