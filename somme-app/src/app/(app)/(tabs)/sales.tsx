import { useCallback, useEffect, useState } from "react"
import { useAuth } from "../../../auth/auth-provider"
import { SalesView } from "../../../features/sales/sales-view"
import { MobileApiError } from "../../../lib/api-client"
import { getSales } from "../../../lib/mobile-api"
import type { MobileSale } from "../../../types/mobile"

export default function SalesScreen() {
  const { token } = useAuth()
  const [sales, setSales] = useState<MobileSale[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMoreSales, setHasMoreSales] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(() => {
    setIsRefreshing(true)
    setPage(1)
    setRefreshVersion((version) => version + 1)
  }, [])

  const loadMore = useCallback(() => {
    if (!hasMoreSales || isLoadingMore || isLoading || isRefreshing) return
    setIsLoadingMore(true)
    setPage((current) => current + 1)
  }, [hasMoreSales, isLoadingMore, isLoading, isRefreshing])

  useEffect(() => {
    if (!token) return
    let active = true

    getSales(token, { page, limit: 30 })
      .then((result) => {
        if (active) {
          setSales((current) => page === 1
            ? result.data
            : [...current, ...result.data.filter((sale) => !current.some((item) => item.id === sale.id))])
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
  }, [token, refreshVersion, page])

  return (
    <SalesView
      error={error}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      isRefreshing={isRefreshing}
      hasMoreSales={hasMoreSales}
      onLoadMore={loadMore}
      onReload={reload}
      sales={sales}
    />
  )
}