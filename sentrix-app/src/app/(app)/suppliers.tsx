import { useEffect, useRef, useState } from "react"
import { useAuth } from "../../auth/auth-provider"
import { SuppliersView } from "../../features/suppliers/suppliers-view"
import {
  createSupplier,
  deleteSupplier,
  getSupplierManagementData,
  getSupplierPriceHistory,
  setSupplierActive,
  updateSupplier,
} from "../../lib/mobile-api"
import type {
  MobileSupplier,
  MobileSupplierInput,
  MobileSupplierPermissions,
} from "../../types/mobile"

export default function SuppliersScreen() {
  const { token, user } = useAuth()
  const [suppliers, setSuppliers] = useState<MobileSupplier[]>([])
  const [permissions, setPermissions] = useState<MobileSupplierPermissions | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const requestVersion = useRef(0)

  useEffect(() => {
    let active = true
    const version = ++requestVersion.current
    if (!token) {
      return () => {
        active = false
      }
    }

    void getSupplierManagementData(token)
      .then((data) => {
        if (!active) return
        setSuppliers(data.suppliers)
        setPermissions(data.permissions)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar los proveedores.")
      })
      .finally(() => {
        if (!active || version !== requestVersion.current) return
        setIsLoading(false)
        setIsRefreshing(false)
      })

    return () => {
      active = false
      requestVersion.current += 1
    }
  }, [refreshVersion, token, user?.id])

  async function saveSupplier(supplierId: string | null, input: MobileSupplierInput) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar proveedores.")
    if (!permissions?.[supplierId ? "edit" : "create"]) throw new Error("No tienes permiso para guardar proveedores.")

    const supplier = supplierId
      ? await updateSupplier(token, supplierId, input)
      : await createSupplier(token, input)
    setSuppliers((current) => supplierId
      ? current.map((item) => item.id === supplierId ? supplier : item)
      : [supplier, ...current])
    return supplier
  }

  async function toggleSupplier(supplierId: string, active: boolean) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar proveedores.")
    if (!permissions?.edit) throw new Error("No tienes permiso para cambiar el estado de los proveedores.")
    const supplier = await setSupplierActive(token, supplierId, active)
    setSuppliers((current) => current.map((item) => item.id === supplierId ? supplier : item))
    return supplier
  }

  async function removeSupplier(supplierId: string) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar proveedores.")
    if (!permissions?.delete) throw new Error("No tienes permiso para eliminar proveedores.")
    await deleteSupplier(token, supplierId)
    setSuppliers((current) => current.filter((supplier) => supplier.id !== supplierId))
  }

  function refreshSuppliers() {
    if (!token) return
    setIsRefreshing(true)
    setError(null)
    setRefreshVersion((version) => version + 1)
  }

  return (
    <SuppliersView
      error={error ?? (!token ? "Inicia sesión con conexión para administrar proveedores." : null)}
      isLoading={Boolean(token) && isLoading}
      isRefreshing={isRefreshing}
      onDelete={removeSupplier}
      onGetPriceHistory={(supplierId) => {
        if (!token) throw new Error("Inicia sesión nuevamente para consultar el historial.")
        return getSupplierPriceHistory(token, supplierId)
      }}
      onRefresh={refreshSuppliers}
      onSave={saveSupplier}
      onToggleActive={toggleSupplier}
      permissions={permissions}
      suppliers={suppliers}
    />
  )
}