/**
 * api-offline-fetch.ts
 *
 * Wraps apiFetchJson with offline detection and queue integration.
 * When offline, enqueues the operation to IndexedDB and returns a local result.
 * When online, falls through to the normal apiFetchJson.
 */
import { apiFetchJson } from "./api-config"
import { pwaDB, db, type SyncItem } from "./pwa-db"
import { getNetworkManager } from "./network-manager"
import { logger } from "@/lib/server/logger"

export interface OfflineFetchOptions {
  /** Sync type for the queue */
  syncType: SyncItem["type"]
  /** Max retries before marking as error */
  maxRetries?: number
  /** Whether this is a mutation (POST/PUT/PATCH/DELETE) */
  isMutation?: boolean
}

export interface OfflineFetchResult<T = unknown> {
  /** Whether the operation was executed online */
  online: boolean
  /** The server response (only when online) */
  data?: T
  /** Local ID when queued offline */
  localId?: string
  /** Status when queued */
  status?: "pending"
}

/**
 * Enhanced apiFetchJson that works offline.
 *
 * - Online: normal fetch, returns server response
 * - Offline: queues to IndexedDB sync queue, returns localId
 *
 * Usage:
 * ```ts
 * const result = await apiFetchJsonOffline("/api/sales", {
 *   method: "POST",
 *   body: JSON.stringify(saleData),
 * }, { syncType: "sale" })
 * ```
 */
export async function apiFetchJsonOffline<T = unknown>(
  path: string,
  options: RequestInit | undefined,
  offlineOptions: OfflineFetchOptions
): Promise<OfflineFetchResult<T>> {
  const isOnline = getNetworkManager().getStatus().isOnline

  if (isOnline) {
    try {
      const data = await apiFetchJson<T>(path, options)
      return { online: true, data }
    } catch (error) {
      // Network fetch failed — fall through to queue
      logger.warn(
        `[OfflineFetch] Online fetch failed for ${path}, queuing: ${error}`
      )
    }
  }

  // Queue offline
  const id = `${offlineOptions.syncType}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`

  let parsedBody: Record<string, unknown> = {}
  if (options?.body && typeof options.body === "string") {
    try {
      parsedBody = JSON.parse(options.body)
    } catch {
      parsedBody = { rawBody: options.body }
    }
  }

  const syncItem: SyncItem = {
    id,
    type: offlineOptions.syncType,
    data: {
      ...parsedBody,
      _offlineEndpoint: path,
      _offlineMethod: options?.method || "POST",
      timestamp: Date.now(),
    },
    timestamp: Date.now(),
    retries: 0,
    maxRetries: offlineOptions.maxRetries ?? 3,
  }

  await db.syncQueue.put(syncItem)

  return {
    online: false,
    localId: id,
    status: "pending",
  }
}

/**
 * Process all pending sync items of a given type.
 * Called automatically when the browser comes back online.
 */
export async function processPendingSyncItems(
  type?: SyncItem["type"]
): Promise<{ synced: number; failed: number }> {
  let items = await db.syncQueue.toArray()
  if (type) {
    items = items.filter((item) => item.type === type)
  }

  let synced = 0
  let failed = 0

  for (const item of items) {
    try {
      const endpoint = String((item.data as Record<string, unknown>)?._offlineEndpoint || "")
      const method = String((item.data as Record<string, unknown>)?._offlineMethod || "POST")

      if (!endpoint) {
        await db.syncQueue.delete(item.id)
        failed++
        continue
      }

      // Strip internal metadata
      const { _offlineEndpoint, _offlineMethod, ...payload } =
        item.data as Record<string, unknown>

      const response = await fetch(endpoint, {
        method: method as string,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          isOfflineSync: true,
          offlineId: item.id,
          originalTimestamp: item.timestamp,
        }),
        credentials: "include",
      })

      if (response.ok) {
        await db.syncQueue.delete(item.id)
        synced++
      } else {
        const newRetries = item.retries + 1
        if (newRetries >= (item.maxRetries ?? 3)) {
          await db.syncQueue.delete(item.id)
          failed++
        } else {
          await db.syncQueue.update(item.id, { retries: newRetries })
        }
      }
    } catch {
      const newRetries = item.retries + 1
      if (newRetries >= (item.maxRetries ?? 3)) {
        await db.syncQueue.delete(item.id)
        failed++
      } else {
        await db.syncQueue.update(item.id, { retries: newRetries })
      }
    }
  }

  return { synced, failed }
}
