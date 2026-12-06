import { useCallback, useEffect, useState } from "react"
import { useAuth } from "../auth/auth-provider"
import { MobileApiError } from "../lib/api-client"
import { getProducts } from "../lib/mobile-api"
import type { MobileProduct, MobileProductPermissions } from "../types/mobile"
import { cacheProducts, getCachedProducts } from "../lib/offline/product-cache"
import { matchesProductSearch } from "../features/catalog/product-search"

const EMPTY_PRODUCT_PERMISSIONS: MobileProductPermissions = {
  create: false,
  edit: false,
  delete: false,
  kardex: false,
}

export function useProductList(options: { search?: string; lowStock?: boolean; categoryId?: string; enabled?: boolean } = {}) {
  const { token, user } = useAuth()
  const { search, lowStock, categoryId, enabled = true } = options
  const cacheScope = user?.branchId || "*"
  const queryKey = `${search || ""}:${lowStock ? "low" : "all"}:${categoryId || "all"}`
  const [products, setProducts] = useState<MobileProduct[]>([])
  const [loadedQuery, setLoadedQuery] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [productPermissions, setProductPermissions] = useState(EMPTY_PRODUCT_PERMISSIONS)

  useEffect(() => {
    if (!enabled || !token || !user?.id) return
    let active = true

    getProducts(token, { search, lowStock, categoryId })
      .then(async (result) => {
        await cacheProducts(user.id, cacheScope, result.data).catch(() => undefined)
        if (active) {
          setProducts(result.data)
          setProductPermissions(result.permissions ?? EMPTY_PRODUCT_PERMISSIONS)
          setError(null)
        }
      })
      .catch(async (loadError: unknown) => {
        if (active) {
          const cachedProducts = await getCachedProducts(user.id, cacheScope).catch(() => [])
          if (!active) return
          const fallbackProducts = cachedProducts.filter((product) => {
            if (categoryId && product.categoryId !== categoryId) return false
            if (lowStock && (product.minimumStock === undefined || product.stock > product.minimumStock)) {
              return false
            }
            return matchesProductSearch(product, search ?? "")
          })
          setError(
            loadError instanceof MobileApiError
              ? loadError.message
              : "No se pudieron cargar los productos. Intenta nuevamente.",
          )
          setProducts(fallbackProducts)
          setProductPermissions(EMPTY_PRODUCT_PERMISSIONS)
        }
      })
      .finally(() => {
        if (active) {
          setLoadedQuery(queryKey)
          setIsRefreshing(false)
        }
      })

    return () => {
      active = false
    }
  }, [token, user?.id, cacheScope, search, lowStock, categoryId, enabled, queryKey, refreshVersion])

  const reload = useCallback(() => {
    setIsRefreshing(true)
    setRefreshVersion((version) => version + 1)
  }, [])

  return {
    products: enabled && loadedQuery === queryKey ? products : [],
    isLoading: enabled && Boolean(token && user?.id) && loadedQuery !== queryKey,
    isRefreshing: enabled && isRefreshing,
    error: enabled && loadedQuery === queryKey ? error : null,
    canCreateProduct: enabled && loadedQuery === queryKey && productPermissions.create,
    productPermissions: enabled && loadedQuery === queryKey ? productPermissions : EMPTY_PRODUCT_PERMISSIONS,
    reload,
  }
}