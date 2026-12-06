import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import * as Crypto from "expo-crypto"
import { useAuth } from "../../auth/auth-provider"
import { BranchesView, type BranchSyncState } from "../../features/branches/branches-view"
import { MobileApiError } from "../../lib/api-client"
import {
  createBranch,
  deleteBranch,
  getBranchManagementData,
  setBranchActive,
  updateBranch,
} from "../../lib/mobile-api"
import {
  cacheBranchPermissions,
  cacheManagedBranches,
  clearCachedBranchPermissions,
  getCachedBranchPermissions,
  getCachedBranches,
  removeCachedBranch,
  upsertCachedBranch,
} from "../../lib/offline/branch-cache"
import { submitOrQueue } from "../../lib/offline/submit-or-queue"
import { useOfflineSync } from "../../lib/offline/sync-provider"
import type { MobileBranch, MobileBranchInput, MobileBranchPermissions } from "../../types/mobile"

export default function BranchesScreen() {
  const { token, user } = useAuth()
  const { isConnected, operations, refresh: refreshOfflineQueue, syncNow } = useOfflineSync()
  const [branches, setBranches] = useState<MobileBranch[]>([])
  const [permissions, setPermissions] = useState<MobileBranchPermissions | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const requestVersion = useRef(0)
  const ownerId = user?.id

  const loadBranches = useCallback(async () => {
    const version = ++requestVersion.current
    if (!token || !ownerId) {
      return
    }

    const cachedBranches = await getCachedBranches(ownerId).catch(() => [])
    const cachedPermissions = await getCachedBranchPermissions(ownerId).catch(() => null)
    if (version !== requestVersion.current) return
    setBranches(cachedBranches)
    setPermissions(cachedPermissions)
    setIsLoading(cachedBranches.length === 0 && !cachedPermissions)
    setError(null)

    if (!isConnected) {
      if (!cachedPermissions) setError("No hay una copia de administración disponible. Conéctate para cargar sucursales.")
      setIsLoading(false)
      setIsRefreshing(false)
      return
    }

    try {
      const data = await getBranchManagementData(token)
      if (version !== requestVersion.current) return
      await Promise.all([
        cacheManagedBranches(ownerId, data.branches),
        cacheBranchPermissions(ownerId, data.permissions),
      ])
      const refreshedBranches = await getCachedBranches(ownerId)
      if (version !== requestVersion.current) return
      setBranches(refreshedBranches)
      setPermissions(data.permissions)
      setError(null)
    } catch (loadError) {
      if (version !== requestVersion.current) return
      if (loadError instanceof MobileApiError && (loadError.status === 401 || loadError.status === 403)) {
        await clearCachedBranchPermissions(ownerId).catch(() => undefined)
        setPermissions(null)
        setError(loadError.message)
      } else {
        setError(cachedBranches.length
          ? "No se pudo actualizar; se muestran los datos guardados en este dispositivo."
          : loadError instanceof Error
            ? loadError.message
            : "No se pudieron cargar las sucursales.")
      }
    } finally {
      if (version === requestVersion.current) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [isConnected, ownerId, token])

  useEffect(() => {
    const timer = setTimeout(() => void loadBranches(), 0)
    return () => {
      clearTimeout(timer)
      requestVersion.current += 1
    }
  }, [loadBranches, refreshVersion])

  useEffect(() => {
    if (!ownerId) return
    const syncedDeletes = operations.filter(
      (operation) => operation.type === "branch.delete" && operation.status === "synced" && operation.branchId,
    )
    for (const operation of syncedDeletes) {
      void removeCachedBranch(ownerId, operation.branchId as string)
    }
  }, [operations, ownerId])

  const branchesWithStatus = useMemo(() => {
    const latestOperation = new Map<string, (typeof operations)[number]>()
    const deletedBranchIds = new Set<string>()
    for (const operation of operations) {
      if (operation.type === "branch.delete" && operation.status === "synced" && operation.branchId) {
        deletedBranchIds.add(operation.branchId)
      }
      if (!operation.type.startsWith("branch.") || operation.status === "synced") continue
      const branchId = operation.type === "branch.create" ? operation.payload.id : operation.branchId
      if (typeof branchId === "string") latestOperation.set(branchId, operation)
    }
    return branches.filter(({ id }) => !deletedBranchIds.has(id)).map((branch): BranchSyncState => {
      const operation = latestOperation.get(branch.id)
      if (!operation) return branch
      const pendingAction = operation.type.slice("branch.".length) as BranchSyncState["pendingAction"]
      return {
        ...branch,
        syncStatus: operation.status === "synced" ? undefined : operation.status,
        pendingAction,
      }
    })
  }, [branches, operations])

  const refresh = useCallback(() => {
    setIsRefreshing(true)
    setRefreshVersion((current) => current + 1)
  }, [])

  const refreshLocalBranches = useCallback(async () => {
    if (ownerId) setBranches(await getCachedBranches(ownerId))
  }, [ownerId])

  const requireUser = useCallback(() => {
    if (!ownerId || !token) throw new Error("Inicia sesión para administrar sucursales.")
    return { ownerId, token }
  }, [ownerId, token])

  const save = useCallback(async (branchId: string | null, fields: Omit<MobileBranchInput, "id">) => {
    const { ownerId: currentOwnerId, token: currentToken } = requireUser()
    if (!permissions?.[branchId ? "edit" : "create"]) throw new Error("No tienes permiso para guardar sucursales.")
    setActionError(null)

    if (!branchId) {
      const id = Crypto.randomUUID()
      const input: MobileBranchInput = { ...fields, id }
      const submission = await submitOrQueue({
        ownerId: currentOwnerId,
        type: "branch.create",
        payload: input,
        forceQueue: !isConnected,
        submit: () => createBranch(currentToken, input),
      })
      const branch = submission.queued
        ? { ...input, id, active: true, createdAt: new Date().toISOString() }
        : submission.result
      await upsertCachedBranch(currentOwnerId, branch)
      await refreshLocalBranches()
      await refreshOfflineQueue()
      if (isConnected && submission.queued) void syncNow()
      return { queued: submission.queued }
    }

    const input: MobileBranchInput = { ...fields }
    const submission = await submitOrQueue({
      ownerId: currentOwnerId,
      type: "branch.update",
      branchId,
      payload: input,
      forceQueue: !isConnected,
      submit: () => updateBranch(currentToken, branchId, input),
    })
    const existing = branches.find(({ id }) => id === branchId)
    if (submission.queued && !existing) throw new Error("No se encontró la sucursal guardada en este dispositivo.")
    const branch: MobileBranch = submission.queued
      ? { ...existing!, ...input, id: branchId }
      : submission.result
    await upsertCachedBranch(currentOwnerId, branch)
    await refreshLocalBranches()
    await refreshOfflineQueue()
    if (isConnected && submission.queued) void syncNow()
    return { queued: submission.queued }
  }, [branches, isConnected, permissions, refreshLocalBranches, refreshOfflineQueue, requireUser, syncNow])

  const toggle = useCallback(async (branchId: string, active: boolean) => {
    const { ownerId: currentOwnerId, token: currentToken } = requireUser()
    if (!permissions?.edit) throw new Error("No tienes permiso para cambiar el estado de sucursales.")
    setActionError(null)
    const submission = await submitOrQueue({
      ownerId: currentOwnerId,
      type: "branch.set-active",
      branchId,
      payload: { active },
      forceQueue: !isConnected,
      submit: () => setBranchActive(currentToken, branchId, active),
    })
    const existing = branches.find(({ id }) => id === branchId)
    if (submission.queued && !existing) throw new Error("No se encontró la sucursal guardada en este dispositivo.")
    const branch: MobileBranch = submission.queued ? { ...existing!, active, id: branchId } : submission.result
    await upsertCachedBranch(currentOwnerId, branch)
    await refreshLocalBranches()
    await refreshOfflineQueue()
    if (isConnected && submission.queued) void syncNow()
    return { queued: submission.queued }
  }, [branches, isConnected, permissions?.edit, refreshLocalBranches, refreshOfflineQueue, requireUser, syncNow])

  const remove = useCallback(async (branchId: string) => {
    const { ownerId: currentOwnerId, token: currentToken } = requireUser()
    if (!permissions?.delete) throw new Error("No tienes permiso para eliminar sucursales.")
    setActionError(null)
    const submission = await submitOrQueue({
      ownerId: currentOwnerId,
      type: "branch.delete",
      branchId,
      payload: {},
      forceQueue: !isConnected,
      submit: () => deleteBranch(currentToken, branchId),
    })
    if (!submission.queued) {
      await removeCachedBranch(currentOwnerId, branchId)
      setBranches((current) => current.filter((branch) => branch.id !== branchId))
    }
    await refreshOfflineQueue()
    if (isConnected && submission.queued) void syncNow()
    return { queued: submission.queued }
  }, [isConnected, permissions?.delete, refreshOfflineQueue, requireUser, syncNow])

  return (
    <BranchesView
      actionError={actionError}
      branches={branchesWithStatus}
      error={error}
      isConnected={isConnected}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onDelete={remove}
      onRefresh={refresh}
      onSave={save}
      onToggleActive={toggle}
      permissions={permissions}
    />
  )
}