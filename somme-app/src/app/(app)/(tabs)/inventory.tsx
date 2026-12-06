import { useCallback, useEffect, useMemo, useState } from "react"
import { router } from "expo-router"
import type { ImagePickerAsset } from "expo-image-picker"
import { useAuth } from "../../../auth/auth-provider"
import { InventoryView } from "../../../features/catalog/inventory-view"
import { useInventoryCategories } from "../../../hooks/use-inventory-categories"
import { useProductList } from "../../../hooks/use-product-list"
import {
  createProduct,
  deleteProduct,
  getProductFormOptions,
  setProductActive,
  suggestProductFeatures,
  suggestProductImages,
  updateProduct,
  uploadProductPhoto,
} from "../../../lib/mobile-api"
import type {
  MobileCategorySummary,
  MobileProductFormOptions,
  MobileProductImageSuggestion,
  MobileProductInput,
  MobileProductSuggestionInput,
} from "../../../types/mobile"

export default function InventoryScreen() {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [productSearchText, setProductSearchText] = useState("")
  const [debouncedProductSearch, setDebouncedProductSearch] = useState("")
  const [productFormOptions, setProductFormOptions] = useState<MobileProductFormOptions | null>(null)
  const [isLoadingProductFormOptions, setIsLoadingProductFormOptions] = useState(false)
  const [productFormOptionsError, setProductFormOptionsError] = useState<string | null>(null)
  const { token } = useAuth()
  const {
    categories,
    isLoading: areCategoriesLoading,
    isRefreshing: areCategoriesRefreshing,
    error: categoriesError,
    reload: reloadCategories,
  } = useInventoryCategories()
  const categoryOptions = useMemo<MobileCategorySummary[]>(
    () => categories.flatMap((category) => [category, ...(category.children ?? [])]),
    [categories],
  )
  const selectedCategory = categoryOptions.find((category) => category.id === selectedCategoryId) ?? null
  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedProductSearch(productSearchText.trim()), 250)
    return () => clearTimeout(timeout)
  }, [productSearchText])
  const {
    products,
    isLoading,
    isRefreshing,
    error,
    canCreateProduct,
    productPermissions,
    reload,
  } = useProductList({
    categoryId: selectedCategory?.id,
    enabled: Boolean(selectedCategory),
    search: debouncedProductSearch || undefined,
  })

  const loadProductFormOptions = useCallback(async () => {
    if (productFormOptions || isLoadingProductFormOptions) return
    if (!token) {
      setProductFormOptionsError("Inicia sesión nuevamente para cargar las opciones del producto.")
      return
    }
    setIsLoadingProductFormOptions(true)
    setProductFormOptionsError(null)
    try {
      setProductFormOptions(await getProductFormOptions(token))
    } catch (error) {
      setProductFormOptionsError(error instanceof Error ? error.message : "No se pudieron cargar las opciones del producto.")
    } finally {
      setIsLoadingProductFormOptions(false)
    }
  }, [isLoadingProductFormOptions, productFormOptions, token])

  async function handleCreateProduct(input: MobileProductInput) {
    if (!token) throw new Error("Inicia sesión nuevamente para crear productos.")
    await createProduct(token, input)
    reload()
    reloadCategories()
  }

  async function handleUpdateProduct(productId: string, input: MobileProductInput) {
    if (!token) throw new Error("Inicia sesión nuevamente para editar productos.")
    await updateProduct(token, productId, input)
    reload()
    reloadCategories()
  }

  async function handleSetProductActive(productId: string, active: boolean) {
    if (!token) throw new Error("Inicia sesión nuevamente para cambiar el estado del producto.")
    await setProductActive(token, productId, active)
    reload()
    reloadCategories()
  }

  async function handleDeleteProduct(productId: string) {
    if (!token) throw new Error("Inicia sesión nuevamente para eliminar productos.")
    const result = await deleteProduct(token, productId)
    reload()
    reloadCategories()
    return result
  }

  async function handleUploadProductPhoto(asset: ImagePickerAsset) {
    if (!token) throw new Error("Inicia sesión nuevamente para subir imágenes.")
    const formData = new FormData()
    const fileName = asset.fileName || `product-photo-${Date.now()}.jpg`
    if (asset.file) {
      formData.append("file", asset.file)
    } else {
      formData.append("file", {
        uri: asset.uri,
        name: fileName,
        type: asset.mimeType || "image/jpeg",
      } as unknown as Blob)
    }
    return (await uploadProductPhoto(token, formData)).path
  }

  async function handleSuggestProductFeatures(input: MobileProductSuggestionInput) {
    if (!token) throw new Error("Inicia sesión nuevamente para usar la asistencia de IA.")
    return suggestProductFeatures(token, input)
  }

  async function handleSuggestProductImages(input: MobileProductSuggestionInput): Promise<{ suggestions: MobileProductImageSuggestion[] }> {
    if (!token) throw new Error("Inicia sesión nuevamente para usar la asistencia de IA.")
    return suggestProductImages(token, input)
  }

  return (
    <InventoryView
      categories={categories}
      categoriesError={categoriesError}
      areCategoriesLoading={areCategoriesLoading}
      areCategoriesRefreshing={areCategoriesRefreshing}
      canCreateProduct={canCreateProduct}
      productPermissions={productPermissions}
      error={error}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      productSearchText={productSearchText}
      onProductSearchChange={setProductSearchText}
      onCreateProduct={handleCreateProduct}
      formOptions={productFormOptions}
      isLoadingFormOptions={isLoadingProductFormOptions}
      formOptionsError={productFormOptionsError}
      onLoadFormOptions={() => void loadProductFormOptions()}
      onUpdateProduct={handleUpdateProduct}
      onSetProductActive={handleSetProductActive}
      onDeleteProduct={handleDeleteProduct}
      onViewProduct={(product) => router.push({ pathname: "/products/[id]", params: { id: product.id } })}
      onViewKardex={(product) => router.push({ pathname: "/products/[id]/kardex", params: { id: product.id } })}
      onUploadProductPhoto={handleUploadProductPhoto}
      onSuggestProductFeatures={handleSuggestProductFeatures}
      onSuggestProductImages={handleSuggestProductImages}
      onReloadCategories={() => void reloadCategories()}
      onReload={() => void reload()}
      onSelectCategory={(categoryId) => {
        setSelectedCategoryId(categoryId)
        setProductSearchText("")
      }}
      onSelectAllCategories={() => {
        setSelectedCategoryId(null)
        setProductSearchText("")
      }}
      selectedCategory={selectedCategory}
      products={products}
      token={token}
    />
  )
}