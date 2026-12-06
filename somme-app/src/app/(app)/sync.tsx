import { SyncView } from "../../features/sync/sync-view"
import { useOfflineSync } from "../../lib/offline/sync-provider"

export default function SyncScreen() {
  const { operations, isLoading, isConnected, isSyncing, error, syncNow, retry } = useOfflineSync()

  return (
    <SyncView
      error={error}
      isConnected={isConnected}
      isLoading={isLoading}
      isSyncing={isSyncing}
      onRetry={(operationId) => void retry(operationId)}
      onSync={() => void syncNow()}
      operations={operations}
    />
  )
}