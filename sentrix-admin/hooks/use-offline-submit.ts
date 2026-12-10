






"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db, type SyncItem } from "@/lib/pwa-db"
import { processPendingSyncItems } from "@/lib/api-offline-fetch"
import { getNetworkManager, type NetworkStatus } from "@/lib/network-manager"
import { logger } from "@/lib/server/logger"
import { toast } from "sonner"

export type SubmitStatus = "idle" | "pending" | "syncing" | "synced" | "error"

export interface SubmitResult {
  status: SubmitStatus
  localId?: string
  error?: string
}

interface UseOfflineSubmitOptions {

  syncType: SyncItem["type"]

  messages?: {
    offlineQueued?: string
    syncSuccess?: string
    syncError?: string
  }
}

export function useOfflineSubmit({
  syncType,
  messages = {},
}: UseOfflineSubmitOptions) {
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>(() =>
    getNetworkManager().getStatus()
  )
  const [currentStatus, setCurrentStatus] = useState<SubmitStatus>("idle")
  const [lastError, setLastError] = useState<string | undefined>()
  const [pendingCount, setPendingCount] = useState(0)
  const retryTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  )


  const pendingItems = useLiveQuery(
    () => db.syncQueue.where("type").equals(syncType).toArray(),
    [syncType]
  )

  useEffect(() => {
    setPendingCount(pendingItems?.length ?? 0)
  }, [pendingItems])


  useEffect(() => {
    const nm = getNetworkManager()
    const unsub = nm.onChange((s) => setNetworkStatus(s))
    return unsub
  }, [])


  useEffect(() => {
    if (networkStatus.isOnline && pendingCount > 0) {
      syncPending()
    }
  }, [networkStatus.isOnline, pendingCount])

  const syncPending = useCallback(async () => {
    setCurrentStatus("syncing")
    try {
      const { synced, failed } = await processPendingSyncItems(syncType)
      if (synced > 0) {
        setCurrentStatus("synced")
        toast.success(
          messages.syncSuccess ||
            `${synced} operación${synced > 1 ? "es" : ""} sincronizada${synced > 1 ? "s" : ""}`
        )
        setTimeout(() => setCurrentStatus("idle"), 3000)
      }
      if (failed > 0) {
        setCurrentStatus("error")
        setLastError(`${failed} operación${failed > 1 ? "es" : ""} fallida${failed > 1 ? "s" : ""}`)
        toast.error(messages.syncError || "Algunas operaciones no se pudieron sincronizar")
      }
    } catch (error) {
      setCurrentStatus("error")
      setLastError(error instanceof Error ? error.message : "Error de sincronización")
    }
  }, [syncType, messages])









  const offlineSubmit = useCallback(
    async <T = unknown>(
      endpoint: string,
      data: Record<string, unknown>,
      options?: { method?: string }
    ): Promise<SubmitResult & { data?: T }> => {
      const isOnline = getNetworkManager().getStatus().isOnline

      if (isOnline) {
        try {
          setCurrentStatus("syncing")
          const response = await fetch(endpoint, {
            method: options?.method || "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
            credentials: "include",
          })

          if (!response.ok) {
            const errorBody = await response.json().catch(() => ({}))
            throw new Error(
              errorBody.error || `${response.status} ${response.statusText}`
            )
          }

          const result = (await response.json()) as T
          setCurrentStatus("synced")
          setTimeout(() => setCurrentStatus("idle"), 2000)
          return { status: "synced", data: result }
        } catch (error) {
          const errorMsg =
            error instanceof Error ? error.message : "Error desconocido"

          if (
            errorMsg.includes("Failed to fetch") ||
            errorMsg.includes("NetworkError") ||
            errorMsg.includes("timeout") ||
            errorMsg.includes("abort")
          ) {
            logger.warn(
              `[OfflineSubmit] Network error, queuing: ${errorMsg}`
            )

          } else {

            setCurrentStatus("error")
            setLastError(errorMsg)
            return { status: "error", error: errorMsg }
          }
        }
      }


      const id = `${syncType}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`

      const syncItem: SyncItem = {
        id,
        type: syncType,
        data: {
          ...data,
          _offlineEndpoint: endpoint,
          _offlineMethod: options?.method || "POST",
          timestamp: Date.now(),
        },
        timestamp: Date.now(),
        retries: 0,
        maxRetries: 3,
      }

      await db.syncQueue.put(syncItem)

      setCurrentStatus("pending")
      toast.info(
        messages.offlineQueued ||
          "Sin conexión — la operación se sincronizará cuando vuelva la red",
        { duration: 5000 }
      )

      return { status: "pending", localId: id }
    },
    [syncType, messages]
  )




  const forceSync = useCallback(async () => {
    return syncPending()
  }, [syncPending])




  const resetStatus = useCallback(() => {
    setCurrentStatus("idle")
    setLastError(undefined)
  }, [])


  useEffect(() => {
    return () => {
      for (const timer of retryTimers.current.values()) {
        clearTimeout(timer)
      }
    }
  }, [])

  return {

    offlineSubmit,

    status: currentStatus,

    error: lastError,

    pendingCount,

    isOnline: networkStatus.isOnline,

    connectionType: networkStatus.connectionType,

    forceSync,

    resetStatus,
  }
}
