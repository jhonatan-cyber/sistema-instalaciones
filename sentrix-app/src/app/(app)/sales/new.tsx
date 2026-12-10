import { useEffect, useMemo, useState } from "react"
import { useRouter } from "expo-router"
import { useAuth } from "../../../auth/auth-provider"
import { NewSaleSkeleton } from "../../../components/skeleton-loader"
import { NewSaleView } from "../../../features/sales/new-sale-view"
import { MobileApiError } from "../../../lib/api-client"
import { createSale, getClients } from "../../../lib/mobile-api"
import { submitOrQueue } from "../../../lib/offline/submit-or-queue"
import { useOfflineSync } from "../../../lib/offline/sync-provider"
import { useProductList } from "../../../hooks/use-product-list"
import { useAppToast } from "../../../components/app-toast"
import type { MobileBranch, MobileClient, MobileProduct } from "../../../types/mobile"

export default function NewSaleScreen() {
  const router = useRouter()
  const { showToast } = useAppToast()
  const { token, user } = useAuth()
  const { refresh: refreshOfflineQueue } = useOfflineSync()
  const [clientName, setClientName] = useState("")
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [clientLookup, setClientLookup] = useState<{
    query: string
    status: "loading" | "success" | "error"
    clients: MobileClient[]
  } | null>(null)
  const [search, setSearch] = useState("")
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null)
  const [selectedQuantities, setSelectedQuantities] = useState<Record<string, number>>({})
  const [selectedSaleProducts, setSelectedSaleProducts] = useState<Record<string, MobileProduct>>({})
  const [paymentMethod, setPaymentMethod] = useState("efectivo")
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const { products, isLoading, error: productsError } = useProductList({ search })

  useEffect(() => {
    let active = true
    const query = clientName.trim()

    if (!token || selectedClientId || !query) {
      return
    }

    const timeout = setTimeout(() => {
      setClientLookup({ query, status: "loading", clients: [] })
      void getClients(token, query)
        .then((result) => {
          if (active) setClientLookup({ query, status: "success", clients: result.filter((client) => client.active) })
        })
        .catch(() => {
          if (active) setClientLookup({ query, status: "error", clients: [] })
        })
    }, 300)

    return () => {
      active = false
      clearTimeout(timeout)
    }
  }, [clientName, selectedClientId, token])

  const currentClientLookup =
    !selectedClientId && clientLookup?.query === clientName.trim() ? clientLookup : null
  const clientSuggestions = currentClientLookup?.status === "success" ? currentClientLookup.clients : []
  const isLoadingClientSuggestions = Boolean(
    token && clientName.trim() && !selectedClientId &&
      (currentClientLookup === null || currentClientLookup.status === "loading"),
  )
  const clientLookupError = currentClientLookup?.status === "error"

  const branchOptions = useMemo(() => {
    const branches = new Map<string, MobileBranch>()
    for (const product of products) {
      for (const branchProduct of product.branchProducts || []) {
        if (branchProduct.branchId && branchProduct.branch) {
          branches.set(branchProduct.branchId, branchProduct.branch)
        }
      }
    }
    return [...branches.values()]
  }, [products])

  const branchId = selectedBranchId || user?.branchId || branchOptions[0]?.id || ""
  const selectedProducts = Object.values(selectedSaleProducts).filter((product) => selectedQuantities[product.id])
  const total = Math.round(
    selectedProducts.reduce((sum, product) => {
      const branchProduct = product.branchProducts?.find((branch) => branch.branchId === branchId)
      const price = Number(branchProduct?.salePrice ?? product.salePrice ?? 0)
      return sum + price * selectedQuantities[product.id]
    }, 0) * 100,
  ) / 100

  function getProductId(product: MobileProduct): string {
    return product.branchProducts?.find((branch) => branch.branchId === branchId)?.id || product.id
  }

  function getAvailableStock(product: MobileProduct): number {
    return product.branchProducts?.find((branch) => branch.branchId === branchId)?.stock ?? product.stock
  }

  function getPrice(product: MobileProduct): number {
    return Number(
      product.branchProducts?.find((branch) => branch.branchId === branchId)?.salePrice ??
        product.salePrice ??
        0,
    )
  }

  function changeQuantity(product: MobileProduct, delta: number) {
    const currentQuantity = selectedQuantities[product.id] || 0
    const nextQuantity = currentQuantity + delta
    if (nextQuantity < 0 || nextQuantity > getAvailableStock(product)) return

    setSelectedQuantities((current) => {
      const updated = { ...current }
      if (nextQuantity === 0) delete updated[product.id]
      else updated[product.id] = nextQuantity
      return updated
    })
    setSelectedSaleProducts((current) => {
      const updated = { ...current }
      if (nextQuantity === 0) delete updated[product.id]
      else updated[product.id] = product
      return updated
    })
  }

  function changeClientName(value: string) {
    setClientName(value)
    setSelectedClientId(null)
  }

  function selectClient(client: MobileClient) {
    setClientName(`${client.firstName} ${client.lastName}`)
    setSelectedClientId(client.id)
  }

  async function submitSale() {
    if (!token || !user?.id || !branchId || !clientName.trim() || !selectedProducts.length || total <= 0) {
      setError("Completa el cliente y selecciona productos con stock y precio disponibles.")
      return
    }

    setError(null)
    setIsSaving(true)
    try {
      const items = selectedProducts.map((product) => ({
        productId: getProductId(product),
        quantity: selectedQuantities[product.id],
        price: getPrice(product),
        priceType: "customer" as const,
      }))

      const saleInput = {
        branchId,
        clientId: selectedClientId,
        clientName: clientName.trim(),
        date: new Intl.DateTimeFormat("sv-SE", { timeZone: "America/La_Paz" }).format(new Date()),
        items,
        paymentMethod,
        payments: [{ method: paymentMethod, amount: total }],
        subtotal: total,
        tax: 0,
        discount: 0,
        total,
      }
      const submission = await submitOrQueue({
        ownerId: user.id,
        type: "sale.create",
        branchId,
        payload: saleInput,
        submit: () => createSale(token, saleInput),
      })
      if (submission.queued) await refreshOfflineQueue()
      showToast(
        submission.queued
          ? "La venta quedó guardada y pendiente de sincronización."
          : "Venta registrada correctamente.",
        submission.queued ? "info" : "success",
      )
      router.replace("/sales")
    } catch (saveError) {
      setError(
        saveError instanceof MobileApiError
          ? saveError.message
          : "No se pudo registrar la venta. Verifica que la caja esté abierta.",
      )
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading && !products.length) {
    return <NewSaleSkeleton />
  }

  return (
    <NewSaleView
      branchId={branchId}
      branchOptions={branchOptions}
      clientLookupError={clientLookupError}
      clientName={clientName}
      clientSuggestions={clientSuggestions}
      clientSuggestionsLoading={isLoadingClientSuggestions}
      error={error}
      getAvailableStock={getAvailableStock}
      getPrice={getPrice}
      isSaving={isSaving}
      onCancel={() => router.replace("/sales")}
      onSelectClient={selectClient}
      onBranchChange={setSelectedBranchId}
      onChangeQuantity={changeQuantity}
      onClientNameChange={changeClientName}
      onPaymentMethodChange={setPaymentMethod}
      onSearchChange={setSearch}
      onSubmit={() => void submitSale()}
      paymentMethod={paymentMethod}
      products={products}
      productsError={productsError}
      search={search}
      selectedProducts={selectedProducts}
      selectedClientId={selectedClientId}
      selectedQuantities={selectedQuantities}
      total={total}
    />
  )
}