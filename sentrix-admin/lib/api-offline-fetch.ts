






import { apiFetchJson } from "./api-config"
import {  db, type SyncItem } from "./pwa-db"
import { getNetworkManager } from "./network-manager"
import { logger } from "@/lib/server/logger"

export interface OfflineFetchOptions {

  syncType: SyncItem["type"]

  maxRetries?: number

  isMutation?: boolean
}

export interface OfflineFetchResult<T = unknown> {

  online: boolean

  data?: T

  localId?: string

  status?: "pending"
}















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

      logger.warn(
        `[OfflineFetch] Online fetch failed for ${path}, queuing: ${error}`
      )
    }
  }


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


      const {   ...payload } =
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
