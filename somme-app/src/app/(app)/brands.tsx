import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import * as Crypto from "expo-crypto"
import type { ImagePickerAsset } from "expo-image-picker"
import { useAuth } from "../../auth/auth-provider"
import { BrandsView, type BrandSyncState } from "../../features/brands/brands-view"
import { MobileApiError } from "../../lib/api-client"
import {
  createBrand,
  deleteBrand,
  getBrandAssets,
  getBrandManagementData,
  setBrandActive,
  uploadBrandLogo,
  updateBrand,
} from "../../lib/mobile-api"
import {
  cacheBrandAssets,
  cacheBrandPermissions,
  cacheManagedBrands,
  clearCachedBrandPermissions,
  getCachedBrandAssets,
  getCachedBrandPermissions,
  getCachedBrands,
  removeCachedBrand,
  upsertCachedBrand,
} from "../../lib/offline/brand-cache"
import { submitOrQueue } from "../../lib/offline/submit-or-queue"
import { useOfflineSync } from "../../lib/offline/sync-provider"
import type { MobileBrand, MobileBrandInput, MobileBrandPermissions } from "../../types/mobile"

export default function BrandsScreen() {
  const { token, user } = useAuth()
  const { isConnected, operations, refresh: refreshOfflineQueue, syncNow } = useOfflineSync()
  const [brands, setBrands] = useState<MobileBrand[]>([])
  const [assets, setAssets] = useState<Awaited<ReturnType<typeof getBrandAssets>>>([])
  const [permissions, setPermissions] = useState<MobileBrandPermissions | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingAssets, setIsLoadingAssets] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const requestVersion = useRef(0)
  const ownerId = user?.id

  const loadBrands = useCallback(async () => {
    const version = ++requestVersion.current
    if (!token || !ownerId) return

    const [cachedBrands, cachedPermissions, cachedAssets] = await Promise.all([
      getCachedBrands(ownerId).catch(() => []),
      getCachedBrandPermissions(ownerId).catch(() => null),
      getCachedBrandAssets(ownerId).catch(() => []),
    ])
    if (version !== requestVersion.current) return
    setBrands(cachedBrands)
    setPermissions(cachedPermissions)
    setAssets(cachedAssets)
    setIsLoading(cachedBrands.length === 0 && !cachedPermissions)
    setError(null)

    if (!isConnected) {
      if (!cachedPermissions) setError("Conéctate para cargar el módulo de Marcas y sus permisos.")
      setIsLoading(false)
      setIsRefreshing(false)
      return
    }

    try {
      const data = await getBrandManagementData(token)
      if (version !== requestVersion.current) return
      await Promise.all([
        cacheManagedBrands(ownerId, data.brands),
        cacheBrandPermissions(ownerId, data.permissions),
      ])
      const refreshedBrands = await getCachedBrands(ownerId)
      if (version !== requestVersion.current) return
      setBrands(refreshedBrands)
      setPermissions(data.permissions)
      setError(null)
      setIsLoadingAssets(true)
      try {
        const availableAssets = await getBrandAssets(token)
        await cacheBrandAssets(ownerId, availableAssets)
        setAssets(availableAssets)
      } catch {
        setAssets(cachedAssets)
      } finally {
        setIsLoadingAssets(false)
      }
    } catch (loadError) {
      if (version !== requestVersion.current) return
      if (loadError instanceof MobileApiError && (loadError.status === 401 || loadError.status === 403)) {
        await clearCachedBrandPermissions(ownerId).catch(() => undefined)
        setPermissions(null)
        setError(loadError.message)
      } else {
        setError(cachedBrands.length
          ? "No se pudo actualizar; se muestran las marcas guardadas en este dispositivo."
          : loadError instanceof Error
            ? loadError.message
            : "No se pudieron cargar las marcas.")
      }
    } finally {
      if (version === requestVersion.current) {
        setIsLoading(false)
        setIsRefreshing(false)
        setIsLoadingAssets(false)
      }
    }
  }, [isConnected, ownerId, token])

  useEffect(() => {
    const timer = setTimeout(() => void loadBrands(), 0)
    return () => {
      clearTimeout(timer)
      requestVersion.current += 1
    }
  }, [loadBrands, refreshVersion])

  useEffect(() => {
    if (!ownerId) return
    for (const operation of operations) {
      if (operation.type === "brand.delete" && operation.status === "synced" && typeof operation.payload.brandId === "string") {
        void removeCachedBrand(ownerId, operation.payload.brandId)
      }
    }
  }, [operations, ownerId])

  const brandsWithStatus = useMemo(() => {
    const latestOperation = new Map<string, (typeof operations)[number]>()
    const deletedBrandIds = new Set<string>()
    for (const operation of operations) {
      if (!operation.type.startsWith("brand.")) continue
      const brandId = operation.type === "brand.create" ? operation.payload.id : operation.payload.brandId
      if (operation.type === "brand.delete" && operation.status === "synced" && typeof brandId === "string") {
        deletedBrandIds.add(brandId)
      }
      if (operation.status !== "synced" && typeof brandId === "string") latestOperation.set(brandId, operation)
    }

    return brands.filter(({ id }) => !deletedBrandIds.has(id)).map((brand): BrandSyncState => {
      const operation = latestOperation.get(brand.id)
      if (!operation) return brand
      return {
        ...brand,
        syncStatus: operation.status === "synced" ? undefined : operation.status,
        pendingAction: operation.type.slice("brand.".length) as BrandSyncState["pendingAction"],
      }
    })
  }, [brands, operations])

  const refresh = useCallback(() => {
    setIsRefreshing(true)
    setRefreshVersion((current) => current + 1)
  }, [])

  const refreshLocalBrands = useCallback(async () => {
    if (ownerId) setBrands(await getCachedBrands(ownerId))
  }, [ownerId])

  const requireUser = useCallback(() => {
    if (!ownerId || !token) throw new Error("Inicia sesión para administrar marcas.")
    return { ownerId, token }
  }, [ownerId, token])

  const uploadLogo = useCallback(async (asset: ImagePickerAsset) => {
    const { ownerId: currentOwnerId, token: currentToken } = requireUser()
    if (!isConnected || !permissions?.edit) throw new Error("Necesitas conexión y permiso de edición para subir logos.")
    const fileName = asset.fileName || `brand-logo-${Date.now()}.jpg`
    const formData = new FormData()
    if (asset.file) {
      formData.append("file", asset.file)
    } else {
      formData.append("file", {
        uri: asset.uri,
        name: fileName,
        type: asset.mimeType || "image/jpeg",
      } as unknown as Blob)
    }
    const response = await uploadBrandLogo(currentToken, formData)
    const updatedAssets = [
      { name: fileName, path: response.path },
      ...assets.filter(({ path }) => path !== response.path),
    ]
    setAssets(updatedAssets)
    await cacheBrandAssets(currentOwnerId, updatedAssets)
    return response.path
  }, [assets, isConnected, permissions?.edit, requireUser])

  const save = useCallback(async (brandId: string | null, fields: Omit<MobileBrandInput, "id">) => {
    const { ownerId: currentOwnerId, token: currentToken } = requireUser()
    if (!permissions?.[brandId ? "edit" : "create"]) throw new Error("No tienes permiso para guardar marcas.")

    if (!brandId) {
      const id = Crypto.randomUUID()
      const input: MobileBrandInput = { ...fields, id }
      const submission = await submitOrQueue({
        ownerId: currentOwnerId,
        type: "brand.create",
        payload: input,
        forceQueue: !isConnected,
        submit: () => createBrand(currentToken, input),
      })
      const brand = submission.queued
        ? { ...input, id, active: true, createdAt: new Date().toISOString(), _count: { products: 0 } }
        : submission.result
      await upsertCachedBrand(currentOwnerId, brand)
      await refreshLocalBrands()
      await refreshOfflineQueue()
      if (isConnected && submission.queued) void syncNow()
      return { queued: submission.queued }
    }

    const submission = await submitOrQueue({
      ownerId: currentOwnerId,
      type: "brand.update",
      payload: { ...fields, brandId },
      forceQueue: !isConnected,
      submit: () => updateBrand(currentToken, brandId, fields),
    })
    const existing = brands.find(({ id }) => id === brandId)
    if (submission.queued && !existing) throw new Error("No se encontró la marca guardada en este dispositivo.")
    const brand: MobileBrand = submission.queued ? { ...existing!, ...fields, id: brandId } : submission.result
    await upsertCachedBrand(currentOwnerId, brand)
    await refreshLocalBrands()
    await refreshOfflineQueue()
    if (isConnected && submission.queued) void syncNow()
    return { queued: submission.queued }
  }, [brands, isConnected, permissions, refreshLocalBrands, refreshOfflineQueue, requireUser, syncNow])

  const toggle = useCallback(async (brandId: string, active: boolean) => {
    const { ownerId: currentOwnerId, token: currentToken } = requireUser()
    if (!permissions?.[active ? "activate" : "deactivate"]) {
      throw new Error("No tienes permiso para cambiar el estado de las marcas.")
    }
    const submission = await submitOrQueue({
      ownerId: currentOwnerId,
      type: "brand.set-active",
      payload: { brandId, active },
      forceQueue: !isConnected,
      submit: () => setBrandActive(currentToken, brandId, active),
    })
    const existing = brands.find(({ id }) => id === brandId)
    if (submission.queued && !existing) throw new Error("No se encontró la marca guardada en este dispositivo.")
    const brand: MobileBrand = submission.queued ? { ...existing!, active } : submission.result
    await upsertCachedBrand(currentOwnerId, brand)
    await refreshLocalBrands()
    await refreshOfflineQueue()
    if (isConnected && submission.queued) void syncNow()
    return { queued: submission.queued }
  }, [brands, isConnected, permissions, refreshLocalBrands, refreshOfflineQueue, requireUser, syncNow])

  const remove = useCallback(async (brandId: string) => {
    const { ownerId: currentOwnerId, token: currentToken } = requireUser()
    if (!permissions?.delete) throw new Error("No tienes permiso para eliminar marcas.")
    const submission = await submitOrQueue({
      ownerId: currentOwnerId,
      type: "brand.delete",
      payload: { brandId },
      forceQueue: !isConnected,
      submit: () => deleteBrand(currentToken, brandId),
    })
    if (!submission.queued) await removeCachedBrand(currentOwnerId, brandId)
    await refreshLocalBrands()
    await refreshOfflineQueue()
    if (isConnected && submission.queued) void syncNow()
    return { queued: submission.queued }
  }, [isConnected, permissions?.delete, refreshLocalBrands, refreshOfflineQueue, requireUser, syncNow])

  return (
    <BrandsView
      actionError={null}
      assets={assets}
      brands={brandsWithStatus}
      error={error ?? (!token ? "Inicia sesión con conexión para administrar marcas." : null)}
      isConnected={isConnected}
      isLoading={Boolean(token) && isLoading}
      isLoadingAssets={isLoadingAssets}
      isRefreshing={isRefreshing}
      onDelete={remove}
      onRefresh={refresh}
      onSave={save}
      onToggleActive={toggle}
      onUploadLogo={uploadLogo}
      permissions={permissions}
    />
  )
}