import { useEffect, useState } from "react"
import { useLocalSearchParams } from "expo-router"
import { useAuth } from "../../../auth/auth-provider"
import { CategoriesView } from "../../../features/catalog/categories-view"
import {
  createSubcategory,
  deleteSubcategory,
  getCategories,
  setSubcategoryActive,
  updateSubcategory,
} from "../../../lib/mobile-api"
import type { MobileCategory, MobileCategoryInput } from "../../../types/mobile"

export default function SubcategoriesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { token, user } = useAuth()
  const [categories, setCategories] = useState<MobileCategory[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const parentCategory = categories.find((category) => category.id === id) ?? null

  useEffect(() => {
    if (!token || !id) return

    let active = true
    void getCategories(token)
      .then((result) => {
        if (!active) return
        setCategories(result.data)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar las subcategorías.")
      })
      .finally(() => {
        if (!active) return
        setIsLoaded(true)
        setIsRefreshing(false)
      })

    return () => {
      active = false
    }
  }, [id, refreshVersion, token, user?.id])

  function reloadCategories() {
    setIsRefreshing(true)
    setError(null)
    setRefreshVersion((version) => version + 1)
  }

  async function saveSubcategory(
    subcategoryId: string | null,
    input: MobileCategoryInput,
    isSubcategory: boolean,
  ) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar subcategorías.")
    if (!isSubcategory) throw new Error("No se pueden crear categorías desde esta vista.")

    if (subcategoryId) await updateSubcategory(token, subcategoryId, input)
    else await createSubcategory(token, input)
    reloadCategories()
  }

  async function toggleSubcategory(subcategoryId: string, active: boolean, isSubcategory: boolean) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar subcategorías.")
    if (!isSubcategory) throw new Error("No se pueden modificar categorías desde esta vista.")
    await setSubcategoryActive(token, subcategoryId, active)
    reloadCategories()
  }

  async function removeSubcategory(subcategoryId: string, isSubcategory: boolean) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar subcategorías.")
    if (!isSubcategory) throw new Error("No se pueden eliminar categorías desde esta vista.")
    const result = await deleteSubcategory(token, subcategoryId)
    reloadCategories()
    return result
  }

  return (
    <CategoriesView
      categories={categories}
      error={error ?? (!token ? "Inicia sesión con conexión para administrar subcategorías." : null)}
      isLoading={Boolean(token && id) && !isLoaded}
      isRefreshing={isRefreshing}
      isSubcategoryView
      onDelete={removeSubcategory}
      onRefresh={reloadCategories}
      onSave={saveSubcategory}
      onToggleActive={toggleSubcategory}
      parentCategory={parentCategory}
    />
  )
}