import { useCallback, useEffect, useState } from "react"
import { useAuth } from "../auth/auth-provider"
import { MobileApiError } from "../lib/api-client"
import { getCategories } from "../lib/mobile-api"
import { cacheCategories, getCachedCategories } from "../lib/offline/category-cache"
import type { MobileCategory } from "../types/mobile"

export function useInventoryCategories() {
  const { token, user } = useAuth()
  const [categories, setCategories] = useState<MobileCategory[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)

  useEffect(() => {
    if (!token || !user?.id) return
    let active = true

    getCategories(token)
      .then(async (result) => {
        await cacheCategories(user.id, result.data).catch(() => undefined)
        if (active) {
          setCategories(result.data)
          setError(null)
        }
      })
      .catch(async (loadError: unknown) => {
        if (!active) return
        const cachedCategories = await getCachedCategories(user.id).catch(() => [])
        if (!active) return
        setCategories(cachedCategories)
        setError(
          loadError instanceof MobileApiError
            ? loadError.message
            : "No se pudieron cargar las categorías. Intenta nuevamente.",
        )
      })
      .finally(() => {
        if (active) {
          setIsLoaded(true)
          setIsRefreshing(false)
        }
      })

    return () => {
      active = false
    }
  }, [token, user?.id, refreshVersion])

  const reload = useCallback(() => {
    setIsLoaded(false)
    setIsRefreshing(true)
    setError(null)
    setRefreshVersion((version) => version + 1)
  }, [])

  return { categories, isLoading: Boolean(token && user?.id) && !isLoaded, isRefreshing, error, reload }
}