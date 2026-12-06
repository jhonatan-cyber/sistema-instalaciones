/**
 * use-offline-operation
 *
 * Wraps any fetch-based mutation with offline detection + queue integration.
 * When online: executes immediately, returns result.
 * When offline: enqueues to Dexie via PWABackgroundSync, returns a local ID
 * and tracks status (pending → syncing → synced | error).
 *
 * Re-syncs automatically when the browser comes back online.
 */
"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db, type SyncItem } from "@/lib/pwa-db"
import { getNetworkManager, type NetworkStatus } from "@/lib/network-manager"
import { logger } from "@/lib/server/logger"

export type OperationStatus = "idle" | "pending" | "syncing" | "synced" | "error"

export interface OfflineOperationResult<T = unknown> {
  /** Local ID assigned to the queued operation */
  id: string
  /** Current status of the operation */
  status: OperationStatus
  /** The server response, available after successful sync */
  data?: T
  /** Error message if status === "error" */
  error?: string
  /** Retry count */
  retries: number
}

interface UseOfflineOperationOptions {
  /** Endpoint URL, e.g. "/api/sales" */
  endpoint: string
  /** HTTP method, default POST */
  method?: string
  /** Sync type for the queue */
  syncType: SyncItem["type"]
  /** Max retries before marking as error */
  maxRetries?: number
  /** Called when sync succeeds */
  onSyncSuccess?: (data: unknown) => void
  /** Called when sync fails permanently */
  onSyncError?: (error: string) => void
}

export function useOfflineOperation({
  endpoint,
  method = "POST",
  syncType,
  maxRetries = 3,
  onSyncSuccess,
  onSyncError,
}: UseOfflineOperationOptions) {
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>(() =>
    getNetworkManager().getStatus()
  )
  const [activeOperations, setActiveOperations] = useState<
    Map<string, OfflineOperationResult>
  >(new Map())
  const retryTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  )

  // Live query for sync queue items of this type
  const pendingItems = useLiveQuery(
    () => db.syncQueue.where("type").equals(syncType).toArray(),
    [syncType]
  )

  // Subscribe to network status
  useEffect(() => {
    const nm = getNetworkManager()
    const unsub = nm.onChange((status) => setNetworkStatus(status))
    return unsub
  }, [])

  // Auto-sync when coming online
  useEffect(() => {
    if (networkStatus.isOnline && pendingItems && pendingItems.length > 0) {
      for (const item of pendingItems) {
        processItem(item)
      }
    }
  }, [networkStatus.isOnline, pendingItems])

  const generateId = useCallback(
    () =>
      `${syncType}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    [syncType]
  )

  const processItem = useCallback(
    async (item: SyncItem) => {
      // Mark as syncing
      setActiveOperations((prev) => {
        const next = new Map(prev)
        const existing = next.get(item.id)
        next.set(item.id, {
          id: item.id,
          status: "syncing" as const,
          retries: item.retries,
        })
        return next
      })

      try {
        const response = await fetch(endpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...item.data,
            isOfflineSync: true,
            offlineId: item.id,
            originalTimestamp: item.timestamp,
          }),
        })

        if (!response.ok) {
          throw new Error(`${response.status} ${response.statusText}`)
        }

        const data = await response.json()

        // Remove from queue
        await db.syncQueue.delete(item.id)

        // Mark as synced
        setActiveOperations((prev) => {
          const next = new Map(prev)
          const existing = next.get(item.id)
          next.set(item.id, {
            id: item.id,
            status: "synced" as const,
            data,
            retries: existing?.retries ?? 0,
          })
          return next
        })

        onSyncSuccess?.(data)

        // Clean up after a delay
        setTimeout(() => {
          setActiveOperations((prev) => {
            const next = new Map(prev)
            next.delete(item.id)
            return next
          })
        }, 5000)
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : "Error desconocido"
        const newRetries = item.retries + 1

        if (newRetries >= maxRetries) {
          // Max retries reached — remove from queue
          await db.syncQueue.delete(item.id)
          setActiveOperations((prev) => {
            const next = new Map(prev)
            const existing = next.get(item.id)
            next.set(item.id, {
              id: item.id,
              status: "error" as const,
              error: errorMsg,
              retries: newRetries,
            })
            return next
          })
          onSyncError?.(errorMsg)
        } else {
          // Update retries and keep in queue
          await db.syncQueue.update(item.id, { retries: newRetries })
          setActiveOperations((prev) => {
            const next = new Map(prev)
            next.set(item.id, {
              id: item.id,
              status: "pending" as const,
              error: errorMsg,
              retries: newRetries,
            })
            return next
          })

          // Schedule retry with exponential backoff
          const delay = 2000 * Math.pow(2, newRetries)
          const timer = setTimeout(() => {
            processItem({ ...item, retries: newRetries })
          }, delay)
          retryTimers.current.set(item.id, timer)
        }
      }
    },
    [endpoint, method, maxRetries, onSyncSuccess, onSyncError]
  )

  /**
   * Execute an operation — online or offline.
   * Returns { id, status } so callers can track progress.
   */
  const execute = useCallback(
    async (data: Record<string, unknown>): Promise<OfflineOperationResult> => {
      const id = generateId()
      const isOnline = getNetworkManager().getStatus().isOnline

      if (isOnline) {
        // Try online first
        try {
          setActiveOperations((prev) => {
            const next = new Map(prev)
            next.set(id, { id, status: "syncing", retries: 0 })
            return next
          })

          const response = await fetch(endpoint, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          })

          if (!response.ok) {
            throw new Error(`${response.status} ${response.statusText}`)
          }

          const responseData = await response.json()

          setActiveOperations((prev) => {
            const next = new Map(prev)
            next.set(id, {
              id,
              status: "synced",
              data: responseData,
              retries: 0,
            })
            return next
          })

          onSyncSuccess?.(responseData)

          setTimeout(() => {
            setActiveOperations((prev) => {
              const next = new Map(prev)
              next.delete(id)
              return next
            })
          }, 5000)

          return { id, status: "synced", data: responseData, retries: 0 }
        } catch (error) {
          // Online fetch failed — fall through to queue
          logger.warn(
            `[OfflineOp] Online fetch failed, queuing offline: ${error}`
          )
        }
      }

      // Queue offline
      const syncItem: SyncItem = {
        id,
        type: syncType,
        data: { ...data, timestamp: Date.now() },
        timestamp: Date.now(),
        retries: 0,
        maxRetries,
      }

      await db.syncQueue.put(syncItem)

      setActiveOperations((prev) => {
        const next = new Map(prev)
        next.set(id, { id, status: "pending", retries: 0 })
        return next
      })

      return { id, status: "pending", retries: 0 }
    },
    [generateId, endpoint, method, syncType, maxRetries, onSyncSuccess]
  )

  /**
   * Manually retry a failed operation
   */
  const retry = useCallback(
    async (operationId: string) => {
      const item = await db.syncQueue.get(operationId)
      if (item) {
        processItem(item)
      }
    },
    [processItem]
  )

  /**
   * Cancel a pending operation
   */
  const cancel = useCallback(async (operationId: string) => {
    await db.syncQueue.delete(operationId)
    const timer = retryTimers.current.get(operationId)
    if (timer) {
      clearTimeout(timer)
      retryTimers.current.delete(operationId)
    }
    setActiveOperations((prev) => {
      const next = new Map(prev)
      next.delete(operationId)
      return next
    })
  }, [])

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      for (const timer of retryTimers.current.values()) {
        clearTimeout(timer)
      }
    }
  }, [])

  return {
    /** Execute an operation (online or offline) */
    execute,
    /** Get the status of a specific operation */
    getStatus: (id: string) => activeOperations.get(id),
    /** All active operations */
    activeOperations: Array.from(activeOperations.values()),
    /** Number of pending operations in queue */
    pendingCount: pendingItems?.length ?? 0,
    /** Whether network is online */
    isOnline: networkStatus.isOnline,
    /** Connection quality info */
    connectionType: networkStatus.connectionType,
    /** Manually retry a failed operation */
    retry,
    /** Cancel a pending operation */
    cancel,
  }
}
