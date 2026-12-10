import { useEffect, useState } from "react"
import { useAuth } from "../../auth/auth-provider"
import { CategoriesView } from "../../features/catalog/categories-view"
import {
  createCategory,
  createSubcategory,
  deleteCategory,
  deleteSubcategory,
  getCategories,
  setCategoryActive,
  setSubcategoryActive,
  updateCategory,
  updateSubcategory,
} from "../../lib/mobile-api"
import type { MobileCategory, MobileCategoryInput } from "../../types/mobile"

export default function CategoriesScreen() {
  const { token, user } = useAuth()
  const [categories, setCategories] = useState<MobileCategory[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)

  useEffect(() => {
    if (!token) return

    let active = true
    void getCategories(token)
      .then((result) => {
        if (!active) return
        setCategories(result.data)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar las categorías.")
      })
      .finally(() => {
        if (!active) return
        setIsLoaded(true)
        setIsRefreshing(false)
      })

    return () => {
      active = false
    }
  }, [refreshVersion, token, user?.id])

  function reloadCategories() {
    setIsRefreshing(true)
    setError(null)
    setRefreshVersion((version) => version + 1)
  }

  async function saveCategory(
    categoryId: string | null,
    input: MobileCategoryInput,
    isSubcategory: boolean,
  ) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar categorías.")

    if (categoryId) {
      if (isSubcategory) await updateSubcategory(token, categoryId, input)
      else await updateCategory(token, categoryId, input)
    } else if (isSubcategory) {
      await createSubcategory(token, input)
    } else {
      await createCategory(token, input)
    }
    reloadCategories()
  }

  async function toggleCategory(categoryId: string, active: boolean, isSubcategory: boolean) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar categorías.")
    if (isSubcategory) await setSubcategoryActive(token, categoryId, active)
    else await setCategoryActive(token, categoryId, active)
    reloadCategories()
  }

  async function removeCategory(categoryId: string, isSubcategory: boolean) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar categorías.")
    const result = isSubcategory
      ? await deleteSubcategory(token, categoryId)
      : await deleteCategory(token, categoryId)
    reloadCategories()
    return result
  }

  return (
    <CategoriesView
      categories={categories}
      error={error ?? (!token ? "Inicia sesión con conexión para administrar categorías." : null)}
      isLoading={Boolean(token) && !isLoaded}
      isRefreshing={isRefreshing}
      onDelete={removeCategory}
      onRefresh={reloadCategories}
      onSave={saveCategory}
      onToggleActive={toggleCategory}
    />
  )
}