import { useCallback, useEffect, useRef, useState } from "react"
import { useAuth } from "../../../auth/auth-provider"
import { QuotationsView } from "../../../features/quotations/quotations-view"
import { MobileApiError } from "../../../lib/api-client"
import {
  createQuotation,
  createSale,
  deleteQuotation,
  getProducts,
  getQuotations,
  updateQuotation,
} from "../../../lib/mobile-api"
import { prepareQuotationSaleItems } from "../../../features/quotations/quotation-inventory"
import type { MobileProduct, MobileQuotation, MobileQuotationInput } from "../../../types/mobile"

export default function QuotationsScreen() {
  const { token, user } = useAuth()
  const [quotations, setQuotations] = useState<MobileQuotation[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loadedToken, setLoadedToken] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const requestVersion = useRef(0)

  useEffect(() => {
    if (!token) return

    let active = true
    const version = ++requestVersion.current

    void getQuotations(token)
      .then((result) => {
        if (!active) return
        setQuotations(result)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(loadError instanceof MobileApiError
          ? loadError.message
          : "No se pudieron cargar las cotizaciones.")
      })
      .finally(() => {
        if (!active || version !== requestVersion.current) return
        setLoadedToken(token)
        setIsRefreshing(false)
      })

    return () => {
      active = false
      requestVersion.current += 1
    }
  }, [refreshVersion, token])

  const onRefresh = useCallback(() => {
    setIsRefreshing(true)
    setRefreshVersion((version) => version + 1)
  }, [])

  const onSave = useCallback(async (quotationId: string | null, input: MobileQuotationInput) => {
    if (!token) throw new Error("Tu sesión expiró. Inicia sesión nuevamente.")
    if (quotationId) await updateQuotation(token, quotationId, input)
    else await createQuotation(token, input)
    onRefresh()
  }, [onRefresh, token])

  const onDelete = useCallback(async (quotationId: string) => {
    if (!token) throw new Error("Tu sesión expiró. Inicia sesión nuevamente.")
    await deleteQuotation(token, quotationId)
    onRefresh()
  }, [onRefresh, token])

  const onConvert = useCallback(async (quotation: MobileQuotation, branchId: string, paymentMethod: string) => {
    if (!token) throw new Error("Tu sesión expiró. Inicia sesión nuevamente.")
    const productIds = [...new Set(quotation.items.flatMap((item) => item.productId ? [item.productId] : []))]
    const products = await getQuotationInventory(token, branchId, productIds)
    const inventoryCheck = prepareQuotationSaleItems(quotation.items, products, branchId)
    if (inventoryCheck.error || !inventoryCheck.items) throw new Error(inventoryCheck.error ?? "No se pudo validar el inventario.")

    await createSale(token, {
      branchId,
      clientId: quotation.clientId,
      clientName: quotation.clientName || "Cliente no registrado",
      date: new Date().toISOString(),
      items: inventoryCheck.items,
      paymentMethod,
      payments: [{ method: paymentMethod, amount: quotation.total }],
      subtotal: quotation.subtotal,
      tax: quotation.tax,
      discount: quotation.discount,
      total: quotation.total,
      quotationId: quotation.id,
    })
    onRefresh()
  }, [onRefresh, token])

  return (
    <QuotationsView
      error={error}
      isLoading={Boolean(token) && loadedToken !== token}
      isRefreshing={isRefreshing}
      onDelete={onDelete}
      onConvert={onConvert}
      onRefresh={onRefresh}
      onSave={onSave}
      quotations={token ? quotations : []}
      token={token}
      user={user}
    />
  )
}

async function getQuotationInventory(token: string, branchId: string, requiredProductIds: string[]): Promise<MobileProduct[]> {
  if (!requiredProductIds.length) return []

  const pageSize = 100
  const firstPage = await getProducts(token, { branchId, limit: pageSize, page: 1 })
  const products = [...firstPage.data]
  const containsRequiredProducts = () => requiredProductIds.every((productId) =>
    products.some((product) =>
      product.id === productId || product.branchProducts?.some((branchProduct) => branchProduct.id === productId),
    ),
  )
  const totalPages = Math.max(1, firstPage.pagination.totalPages)

  for (let firstPageInBatch = 2; firstPageInBatch <= totalPages && !containsRequiredProducts(); firstPageInBatch += 4) {
    const pages = Array.from(
      { length: Math.min(4, totalPages - firstPageInBatch + 1) },
      (_, index) => firstPageInBatch + index,
    )
    const nextPages = await Promise.all(pages.map((page) => getProducts(token, { branchId, limit: pageSize, page })))
    products.push(...nextPages.flatMap((page) => page.data))
  }

  return products
}