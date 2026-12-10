import { useCallback, useEffect, useRef, useState } from "react"
import { useAuth } from "../../auth/auth-provider"
import { PurchasesView } from "../../features/purchases/purchases-view"
import { isAdministratorRoleName } from "../../features/permissions/permission-matrix"
import {
  createPurchase,
  deletePurchase,
  getBranches,
  getProducts,
  getPurchases,
  getSupplierManagementData,
  payPurchase,
  receivePurchase,
  updatePurchase,
} from "../../lib/mobile-api"
import type {
  MobileBranch,
  MobileProduct,
  MobilePurchase,
  MobilePurchaseInput,
  MobilePurchaseReceiptInput,
  MobileSupplier,
} from "../../types/mobile"

export default function PurchasesScreen() {
  const { token, user } = useAuth()
  const isAdministrator = isAdministratorRoleName(user?.role)
  const [purchases, setPurchases] = useState<MobilePurchase[]>([])
  const [branches, setBranches] = useState<MobileBranch[]>([])
  const [suppliers, setSuppliers] = useState<MobileSupplier[]>([])
  const [branchId, setBranchId] = useState<string | null>(() => isAdministrator ? "all" : user?.branchId ?? null)
  const [error, setError] = useState<string | null>(null)
  const [branchError, setBranchError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [loadedQueryKey, setLoadedQueryKey] = useState<string | null>(null)
  const requestVersion = useRef(0)
  const queryKey = JSON.stringify([user?.id, branchId, refreshVersion])
  const isLoading = Boolean(token && branchId && loadedQueryKey !== queryKey)

  useEffect(() => {
    if (!token) return
    let active = true

    void Promise.allSettled([getBranches(token), getSupplierManagementData(token)]).then(([branchResult, supplierResult]) => {
      if (!active) return

      if (branchResult.status === "fulfilled") {
        const availableBranches = branchResult.value.filter((branch) => branch.active !== false)
        setBranches(availableBranches)
        setBranchError(null)
        setBranchId((current) => current ?? (isAdministrator ? "all" : user?.branchId ?? null))
      } else {
        setBranches(user?.branchId
          ? [{ id: user.branchId, name: "Sucursal asignada", active: true }]
          : [])
        setBranchError(branchResult.reason instanceof Error
          ? branchResult.reason.message
          : "No se pudieron cargar las sucursales.")
      }

      if (supplierResult.status === "fulfilled") {
        setSuppliers(supplierResult.value.suppliers.filter((supplier) => supplier.active))
      } else {
        setSuppliers([])
        setError(supplierResult.reason instanceof Error
          ? supplierResult.reason.message
          : "No se pudieron cargar los proveedores.")
      }
    })

    return () => {
      active = false
    }
  }, [isAdministrator, token, user?.branchId])

  useEffect(() => {
    if (!token || !branchId) return
    let active = true
    const version = ++requestVersion.current

    void getPurchases(token, branchId)
      .then((result) => {
        if (active) setPurchases(result)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar las compras.")
      })
      .finally(() => {
        if (!active || version !== requestVersion.current) return
        setLoadedQueryKey(queryKey)
        setIsRefreshing(false)
      })

    return () => {
      active = false
      requestVersion.current += 1
    }
  }, [branchId, queryKey, token])

  const refreshPurchases = useCallback(() => {
    setIsRefreshing(true)
    setError(null)
    setRefreshVersion((current) => current + 1)
  }, [])

  const searchProducts = useCallback(async (search: string, selectedBranchId: string, supplierId: string): Promise<MobileProduct[]> => {
    if (!token) throw new Error("Inicia sesión para buscar productos.")
    const result = await getProducts(token, {
      search,
      branchId: selectedBranchId,
      supplierId,
      limit: 50,
    })
    return result.data
  }, [token])

  async function savePurchase(purchaseId: string | null, input: MobilePurchaseInput) {
    if (!token) throw new Error("Inicia sesión nuevamente para guardar la compra.")
    if (purchaseId) await updatePurchase(token, purchaseId, input)
    else await createPurchase(token, input)
    refreshPurchases()
  }

  async function removePurchase(purchaseId: string) {
    if (!token) throw new Error("Inicia sesión nuevamente para eliminar la compra.")
    await deletePurchase(token, purchaseId)
  }

  async function receivePurchaseItems(purchaseId: string, input: MobilePurchaseReceiptInput) {
    if (!token) throw new Error("Inicia sesión nuevamente para recibir la compra.")
    await receivePurchase(token, purchaseId, input)
    refreshPurchases()
  }

  async function registerPayment(purchaseId: string) {
    if (!token) throw new Error("Inicia sesión nuevamente para pagar la compra.")
    await payPurchase(token, purchaseId)
  }

  return (
    <PurchasesView
      branchError={branchError}
      branchId={branchId}
      branches={branches}
      error={token ? error : "Inicia sesión para consultar las compras."}
      isAdministrator={isAdministrator}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onDelete={removePurchase}
      onPay={registerPayment}
      onReceive={receivePurchaseItems}
      onRefresh={refreshPurchases}
      onSave={savePurchase}
      onSelectBranch={(nextBranchId) => {
        if (nextBranchId !== branchId) setPurchases([])
        setError(null)
        setBranchId(nextBranchId)
      }}
      purchases={purchases}
      searchProducts={searchProducts}
      suppliers={suppliers}
    />
  )
}