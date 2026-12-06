import { logger } from "@/lib/server/logger";
import { useState, useEffect, useCallback, useRef } from "react"
import type { Category, Product } from "@/lib/types"
import { useDebounce } from "./use-debounce"
import { getPusherClient, PUSHER_CHANNELS, PUSHER_EVENTS } from "@/lib/pusher"
import { useInventoryData } from "@/hooks/use-inventory-data"
import { getInventoryEmptyMessage } from "@/hooks/inventory/inventory-management-helpers"

const INVENTORY_VIEW_KEY = "inventory:view"
const INVENTORY_CATEGORY_ID_KEY = "inventory:selectedCategoryId"

function readInventoryParam(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback
  return new URL(window.location.href).searchParams.get(name) || fallback
}

export function useInventoryManagement() {
  const hasMountedFilters = useRef(false)
  const [view, setView] = useState<"categories" | "products">(() => {
    if (typeof window === "undefined") return "categories"
    const saved = readInventoryParam("view", window.sessionStorage.getItem(INVENTORY_VIEW_KEY) || "categories")
    return saved === "products" ? "products" : "categories"
  })
  const [layout, setLayout] = useState<"table" | "cards">(() => readInventoryParam("layout", "table") === "cards" ? "cards" : "table")
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [pendingSelectedCategoryId, setPendingSelectedCategoryId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null
    return readInventoryParam("category", window.sessionStorage.getItem(INVENTORY_CATEGORY_ID_KEY) || "") || null
  })
  const [branchFilter, setBranchFilter] = useState<string>(() => readInventoryParam("branch", "all"))
  const [search, setSearch] = useState(() => readInventoryParam("q", ""))
  const debouncedSearch = useDebounce(search, 300)
  const [categoryFilter, setCategoryFilter] = useState<string>(() => readInventoryParam("category", "all"))
  const [subcategoryFilter, setSubcategoryFilter] = useState<string>(() => readInventoryParam("subcategory", "all"))
  const [supplierFilter, setSupplierFilter] = useState<string>(() => readInventoryParam("supplier", "all"))
  const [brandFilter, setBrandFilter] = useState<string>(() => readInventoryParam("brand", "all"))
  const [itemsPerPage, setItemsPerPage] = useState<number>(() => Number(readInventoryParam("limit", "20")) || 20)
  const [currentPage, setCurrentPage] = useState<number>(() => Math.max(1, Number(readInventoryParam("page", "1")) || 1))
  const [formOpen, setFormOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false)
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [detailProduct, setDetailProduct] = useState<Product | null>(null)
  const [productToDelete, setProductToDelete] = useState<Product | null>(null)
  const [productToToggle, setProductToToggle] = useState<Product | null>(null)
  const [branchToToggle, setBranchToToggle] = useState<string | null>(null)
  const [nextActive, setNextActive] = useState<boolean>(true)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const pusher = getPusherClient()
    if (!pusher) return

    const channel = pusher.subscribe(PUSHER_CHANNELS.INVENTORY)
    channel.bind(PUSHER_EVENTS.INVENTORY_UPDATE, () => {
      setRefreshKey((prev) => prev + 1)
    })

    return () => {
      pusher.unsubscribe(PUSHER_CHANNELS.INVENTORY)
    }
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    window.sessionStorage.setItem(INVENTORY_VIEW_KEY, view)
  }, [view])

  useEffect(() => {
    if (typeof window === "undefined") return
    const url = new URL(window.location.href)
    const values: Record<string, string> = {
      view,
      layout,
      q: search,
      category: categoryFilter,
      subcategory: subcategoryFilter,
      supplier: supplierFilter,
      brand: brandFilter,
      branch: branchFilter,
      page: String(currentPage),
      limit: String(itemsPerPage),
    }
    for (const [key, value] of Object.entries(values)) {
      if (!value || value === "all" || (key === "page" && value === "1") || (key === "limit" && value === "20")) {
        url.searchParams.delete(key)
      } else {
        url.searchParams.set(key, value)
      }
    }
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`)
  }, [view, layout, search, categoryFilter, subcategoryFilter, supplierFilter, brandFilter, branchFilter, currentPage, itemsPerPage])

  const {
    categories,
    suppliers,
    branches,
    brands,
    products,
    totalPages,
    stats,
    isLoading,
    refetchAll,
    deleteProduct,
    toggleProductActive,
    isToggling,
  } = useInventoryData({
    selectedCategoryId: selectedCategory?.id,
    search: debouncedSearch,
    categoryId: categoryFilter,
    subcategoryId: subcategoryFilter,
    supplierId: supplierFilter,
    brandId: brandFilter,
    branchId: branchFilter,
    page: currentPage,
    limit: itemsPerPage,
    grouped: true,
    cacheBust: String(refreshKey),
  })

  useEffect(() => {
    if (view !== "products") return
    if (!pendingSelectedCategoryId) return
    if (categories.length === 0) return

    const category = categories.find((item) => item.id === pendingSelectedCategoryId) ?? null
    if (category) {
      setSelectedCategory(category)
      setCategoryFilter(category.id)
      setView("products")
    }
    setPendingSelectedCategoryId(null)
  }, [pendingSelectedCategoryId, categories, view])

  useEffect(() => {
    if (!hasMountedFilters.current) {
      hasMountedFilters.current = true
      return
    }
    setCurrentPage(1)
  }, [
    debouncedSearch,
    categoryFilter,
    subcategoryFilter,
    supplierFilter,
    brandFilter,
    branchFilter,
    itemsPerPage,
    selectedCategory?.id,
  ])

  const handleNew = useCallback(() => {
    setSelectedProduct(null)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((product: Product) => {
    setSelectedProduct(product)
    setFormOpen(true)
  }, [])

  const handleViewDetail = useCallback((product: Product) => {
    setDetailProduct(product)
    setDetailDialogOpen(true)
  }, [])

  const handleCategoryFilterChange = useCallback((value: string) => {
    setCategoryFilter(value)
    setSelectedCategory(null)
    setSubcategoryFilter("all")
    setCurrentPage(1)
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(INVENTORY_CATEGORY_ID_KEY)
    }
  }, [])

  const handleCategorySelect = useCallback((category: Category | null) => {
    setSelectedCategory(category)
    setCategoryFilter(category?.id || "all")
    setSubcategoryFilter("all")
    setView(category ? "products" : "categories")
    setCurrentPage(1)
    if (typeof window !== "undefined") {
      if (category?.id) {
        window.sessionStorage.setItem(INVENTORY_CATEGORY_ID_KEY, category.id)
      } else {
        window.sessionStorage.removeItem(INVENTORY_CATEGORY_ID_KEY)
      }
    }
  }, [])

  const handleDelete = useCallback((product: Product) => {
    setProductToDelete(product)
    setDeleteDialogOpen(true)
  }, [])

  const confirmDelete = useCallback(async () => {
    if (!productToDelete) return

    try {
      await deleteProduct(productToDelete.id)
      await refetchAll()
      setRefreshKey((prev) => prev + 1)
    } catch (error) {
      logger.error("Error deleting product:", error)
    } finally {
      setDeleteDialogOpen(false)
      setProductToDelete(null)
    }
  }, [deleteProduct, productToDelete, refetchAll])

  const handleRequestToggleActive = useCallback(
    (product: Product, active: boolean, branchId?: string | null) => {
      setProductToToggle(product)
      setNextActive(active)
      setBranchToToggle(branchId || null)
      setToggleDialogOpen(true)
    },
    [],
  )

  const toggleActive = useCallback(
    async (productId: string, active: boolean, branchId?: string | null) => {
      await toggleProductActive(productId, active, branchId)
      await refetchAll()
      setRefreshKey((prev) => prev + 1)
    },
    [refetchAll, toggleProductActive],
  )

  const confirmToggleActive = useCallback(async () => {
    if (!productToToggle) return

    await toggleActive(productToToggle.id, nextActive, branchToToggle)
    setToggleDialogOpen(false)
    setProductToToggle(null)
    setBranchToToggle(null)
  }, [productToToggle, nextActive, branchToToggle, toggleActive])

  const handleFormSuccess = useCallback((_product?: Product) => {
    void refetchAll()
    setRefreshKey((prev) => prev + 1)
    setSelectedProduct(null)
    setFormOpen(false)
  }, [refetchAll])

  const emptyMessage = getInventoryEmptyMessage({
    search: debouncedSearch,
    categoryFilter,
    subcategoryFilter,
    supplierFilter,
    brandFilter,
  })

  return {
    refreshKey,
    view,
    layout,
    categories,
    selectedCategory,
    suppliers,
    brands,
    branches,
    branchFilter,
    search,
    categoryFilter,
    subcategoryFilter,
    supplierFilter,
    brandFilter,
    itemsPerPage,
    currentPage,
    isLoading,
    formOpen,
    deleteDialogOpen,
    toggleDialogOpen,
    detailDialogOpen,
    selectedProduct,
    detailProduct,
    productToDelete,
    productToToggle,
    branchToToggle,
    nextActive,
    isToggling,
    paginatedProducts: products,
    totalPages,
    stats,
    emptyMessage,
    setView,
    setLayout,
    setSelectedCategory,
    setBranchFilter,
    setSearch,
    setCategoryFilter: handleCategoryFilterChange,
    setSubcategoryFilter,
    setSupplierFilter,
    setBrandFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setToggleDialogOpen,
    setDetailDialogOpen,
    setSelectedProduct,
    setDetailProduct,
    setProductToDelete,
    setProductToToggle,
    setBranchToToggle,
    setNextActive,
    handleNew,
    handleEdit,
    handleViewDetail,
    handleCategorySelect,
    handleDelete,
    confirmDelete,
    handleRequestToggleActive,
    toggleActive,
    confirmToggleActive,
    handleFormSuccess,
  }
}
