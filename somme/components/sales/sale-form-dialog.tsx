"use client"

import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import type { Sale, Client, Product, Quotation } from "@/lib/types"
import { apiFetchJson } from "@/lib/api-config"
import { ModalLayout } from "@/components/ui/modal-layout"
import { ShoppingCart, CheckCircle2, AlertCircle } from "lucide-react"
import { SaleFormProvider } from "./use-sale-form-context"
import { ClientSection } from "./form-sections/ClientSection"
import { BranchSection } from "./form-sections/BranchSection"
import { ItemsSection } from "./form-sections/ItemsSection"
import { SummarySection } from "./form-sections/SummarySection"
import { useSaleFormLogic } from "./use-sale-form-logic"
import { getProductForBranch } from "./sale-product-utils"
import {
  Form,
} from "@/components/ui/form"

interface SaleFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sale: Sale | null
  quotation?: Quotation | null
  onSuccess: () => void
  clients?: Client[]
}

export function SaleFormDialog({
  open,
  onOpenChange,
  sale,
  quotation,
  onSuccess,
  clients: preloadedClients = [],
}: SaleFormDialogProps) {
  const { user } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [productSearchQuery, setProductSearchQuery] = useState("")
  const [productsLoading, setProductsLoading] = useState(false)
  const [productsError, setProductsError] = useState<string | null>(null)

  const {
    form,
    fields,
    isSubmitting,
    setIsSubmitting,
    clients,
    setClients,
    branches,
    openCashBranchIds,
    clientOpen,
    setClientOpen,
    productOpen,
    setProductOpen,
    selectedClient,
    setSelectedClient,
    isManualClient,
    setIsManualClient,
    isAdmin,
    subtotal,
    tax,
    total,
    fetchClients,
    fetchBranches,
    fetchOpenCashBranches,
    handleClientSelect,
    handleProductSelect,
    handleAddItem,
    handleRemoveItem,
    addProductToCart,
    validateStock,
    onSubmit,
    setValidateProducts,
  } = useSaleFormLogic({ sale, quotation, onSuccess: () => { onSuccess(); onOpenChange(false) }, user })

  // Load data when dialog opens
  useEffect(() => {
    if (!open) return

    if (preloadedClients.length > 0) {
      setClients(preloadedClients)
    } else {
      fetchClients()
    }
    fetchBranches()
    fetchOpenCashBranches()
  }, [open])

  // Fetch products when branch changes
  const selectedBranchId = form.watch("branchId")

  useEffect(() => {
    if (
      !open ||
      !selectedBranchId ||
      selectedBranchId === "none" ||
      !openCashBranchIds.includes(selectedBranchId)
    ) {
      setProducts([])
      setProductsError(null)
      return
    }

    const controller = new AbortController()
    const loadProducts = async () => {
      try {
        setProductsLoading(true)
        setProductsError(null)
        const params = new URLSearchParams({
          limit: "1000",
          branchId: selectedBranchId,
          grouped: "true",
          active: "true",
        })
        if (productSearchQuery.trim()) params.set("search", productSearchQuery.trim())

        const response = await apiFetchJson<
          Product[] | { data: Product[]; pagination: { total: number } }
        >(`/api/products?${params.toString()}`, { signal: controller.signal })
        const data = Array.isArray(response) ? response : response?.data
        setProducts(Array.isArray(data) ? data : [])
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return
        setProducts([])
        setProductsError("No se pudieron cargar los productos. Intenta nuevamente.")
      } finally {
        setProductsLoading(false)
      }
    }

    void loadProducts()

    return () => {
      controller.abort()
    }
  }, [open, selectedBranchId, productSearchQuery, openCashBranchIds])

  const watchItems = form.watch("items") || []

  const filteredProducts = useMemo(() => {
    if (isAdmin && !selectedBranchId) return []
    const branchToFilter = selectedBranchId
    if (!branchToFilter || branchToFilter === "none") return []
    if (!openCashBranchIds.includes(branchToFilter)) return []

    const selectedProductIds = watchItems
      .map((item) => item.productId)
      .filter((id) => id)

    return products
      .filter((product) => {
        const branchProduct = getProductForBranch(product, branchToFilter)
        return !!branchProduct && branchProduct.active !== false && branchProduct.stock > 0
      })
      .filter((product) => !selectedProductIds.includes(product.id))
  }, [products, selectedBranchId, watchItems, isAdmin, openCashBranchIds])

  useEffect(() => {
    setValidateProducts(products)
  }, [products, setValidateProducts])

  const contextValue = {
    form,
    user,
    sale,
    quotation,
    clients,
    branches,
    fields,
    openCashBranchIds,
    isAdmin,
    isManualClient,
    setIsManualClient,
    selectedClient,
    setSelectedClient,
    clientOpen,
    setClientOpen,
    productOpen,
    setProductOpen,
    productSearchQuery,
    setProductSearchQuery,
    productsLoading,
    productsError,
    filteredProducts,
    availableProducts: products,
    subtotal,
    tax,
    total,
    handleAddItem,
    handleRemoveItem,
    handleProductSelect,
    handleClientSelect,
  }

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      dataModal="sale-form"
      closeOnClickOutside={false}
      closeOnEscape={false}
      title={
        sale
          ? "Editar Venta"
          : quotation
            ? "Convertir Cotización a Venta"
            : "Nueva Venta"
      }
      description={
        sale
          ? "Modifica la información de la venta"
          : quotation
            ? "Convierte una cotización en una venta"
            : "Registra una nueva venta en el sistema"
      }
      icon={<ShoppingCart className="h-5 w-5" />}
      maxWidth="5xl"
      headerColor="primary"
      formId="sale-form"
      onSubmit={form.handleSubmit(onSubmit)}
      onCancel={() => onOpenChange(false)}
      submitLabel={
        isSubmitting
          ? "Guardando..."
          : sale
            ? "Actualizar Venta"
            : "Crear Venta"
      }
      cancelLabel="Cancelar"
      isSubmitting={isSubmitting}
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          disabled: isSubmitting,
          className:
            "min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first",
        },
        {
          label: isSubmitting
            ? "Guardando..."
            : sale
              ? "Actualizar Venta"
              : "Crear Venta",
          onClick: form.handleSubmit(onSubmit),
          disabled: isSubmitting,
          loading: isSubmitting,
          type: "submit",
          form: "sale-form",
          className:
            "min-w-[120px] bg-green-600 hover:bg-green-700 rounded-full w-full sm:w-auto gap-2",
        },
      ]}
    >
      <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-4 sm:space-y-5">
        <SaleFormProvider value={contextValue}>
          <Form {...form}>
            <form
              id="sale-form"
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4 sm:space-y-5"
            >
              <ClientSection />
              <BranchSection />
              <ItemsSection />
              <SummarySection />
            </form>
          </Form>
        </SaleFormProvider>
      </div>
    </ModalLayout>
  )
}
