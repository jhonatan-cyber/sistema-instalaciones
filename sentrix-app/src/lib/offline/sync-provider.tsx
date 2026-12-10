import { AppState } from "react-native"
import * as Network from "expo-network"
import type { NetworkState } from "expo-network"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useAuth } from "../../auth/auth-provider"
import { syncMobileOperations } from "../mobile-api"
import { MobileApiError } from "../api-client"
import { getMobileDatabase } from "./database"
import { SQLiteOperationStore } from "./operation-store"
import { syncTechnicalVisitReports } from "../../features/technical-visits/technical-visit-sync-service"
import {
  syncPendingOperations,
  type OfflineOperation,
  type SyncSummary,
} from "./operation-sync"

type OfflineSyncContextValue = {
  operations: OfflineOperation[]
  isConnected: boolean
  isLoading: boolean
  isSyncing: boolean
  error: string | null
  summary: SyncSummary | null
  refresh: () => Promise<void>
  syncNow: () => Promise<void>
  retry: (operationId: string) => Promise<void>
}

const OfflineSyncContext = createContext<OfflineSyncContextValue | null>(null)
const operationStore = new SQLiteOperationStore(getMobileDatabase)

function connectionAvailable(state: NetworkState) {
  return Boolean(state.isConnected && state.isInternetReachable !== false)
}

export function OfflineSyncProvider({ children }: { children: ReactNode }) {
  const { user, token } = useAuth()
  const [operations, setOperations] = useState<OfflineOperation[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [summary, setSummary] = useState<SyncSummary | null>(null)
  const [loadedOwnerId, setLoadedOwnerId] = useState<string | null>(null)
  const ownerId = user?.id

  const refresh = useCallback(async () => {
    if (!ownerId) {
      setOperations([])
      return
    }

    try {
      const currentOperations = await operationStore.listForUser(ownerId)
      setOperations(currentOperations)
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudo leer la cola local de sincronización.",
      )
    }
  }, [ownerId])

  useEffect(() => {
    let active = true
    if (!ownerId) return

    void operationStore
      .recoverInterrupted(ownerId)
      .then(() => operationStore.listForUser(ownerId))
      .then((currentOperations) => {
        if (active) {
          setOperations(currentOperations)
          setLoadedOwnerId(ownerId)
          setError(null)
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setLoadedOwnerId(ownerId)
          setError(
            loadError instanceof Error
              ? loadError.message
              : "No se pudo restaurar la cola local de sincronización.",
          )
        }
      })
    return () => {
      active = false
    }
  }, [ownerId])

  const syncNow = useCallback(async () => {
    if (!ownerId || !token) return

    setIsSyncing(true)
    setError(null)
    try {
      const result = await syncPendingOperations(operationStore, ownerId, async (pending) => {
        const response = await syncMobileOperations(token, pending)
        return response.results
      })
      setSummary(result)
      await syncTechnicalVisitReports(ownerId, token)
      setError(null)
    } catch (syncError) {
      setError(
        syncError instanceof MobileApiError
          ? syncError.message
          : syncError instanceof Error
            ? syncError.message
            : "No se pudieron sincronizar las operaciones.",
      )
    } finally {
      await refresh()
      setIsSyncing(false)
    }
  }, [ownerId, refresh, token])

  const retry = useCallback(
    async (operationId: string) => {
      if (!ownerId) return
      await operationStore.retryFailed(ownerId, operationId)
      await refresh()
      if (token) await syncNow()
    },
    [ownerId, refresh, syncNow, token],
  )

  useEffect(() => {
    let active = true

    const updateConnection = (state: NetworkState) => {
      if (active) setIsConnected(connectionAvailable(state))
    }

    void Network.getNetworkStateAsync().then(updateConnection).catch(() => {
      if (active) setIsConnected(false)
    })
    const networkSubscription = Network.addNetworkStateListener(updateConnection)
    const appStateSubscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void Network.getNetworkStateAsync().then(updateConnection).catch(() => {
          if (active) setIsConnected(false)
        })
      }
    })

    return () => {
      active = false
      networkSubscription.remove()
      appStateSubscription.remove()
    }
  }, [])

  useEffect(() => {
    if (isConnected && token && ownerId) {
      void Promise.resolve().then(syncNow)
    }
  }, [isConnected, ownerId, syncNow, token])

  const value = useMemo(
    () => ({
      operations: ownerId && loadedOwnerId === ownerId ? operations : [],
      isConnected,
      isLoading: Boolean(ownerId && loadedOwnerId !== ownerId),
      isSyncing,
      error,
      summary,
      refresh,
      syncNow,
      retry,
    }),
    [operations, ownerId, loadedOwnerId, isConnected, isSyncing, error, summary, refresh, syncNow, retry],
  )

  return <OfflineSyncContext.Provider value={value}>{children}</OfflineSyncContext.Provider>
}

export function useOfflineSync(): OfflineSyncContextValue {
  const context = useContext(OfflineSyncContext)
  if (!context) throw new Error("useOfflineSync debe usarse dentro de OfflineSyncProvider")
  return context
}