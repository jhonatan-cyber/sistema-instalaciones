/**
 * OfflineSyncStatus
 *
 * Global indicator that shows:
 * - Online/offline pill (green/amber/red) in the nav
 * - Pending operations count badge
 * - Toast notifications for sync events
 * - Retry button for failed operations
 */
"use client"

import { useEffect, useState } from "react"
import { logger } from "@/lib/server/logger";
import { useLiveQuery } from "dexie-react-hooks"
import { db } from "@/lib/pwa-db"
import { getNetworkManager, type NetworkStatus } from "@/lib/network-manager"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Wifi,
  WifiOff,
  CloudOff,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
} from "lucide-react"

/**
 * Compact online/offline pill — use in nav/header
 */
export function OnlineStatusPill() {
  const [status, setStatus] = useState<NetworkStatus>(() =>
    getNetworkManager().getStatus()
  )

  useEffect(() => {
    const nm = getNetworkManager()
    const unsub = nm.onChange((s) => setStatus(s))
    return unsub
  }, [])

  return (
    <div className="flex items-center gap-1.5">
      {status.isOnline ? (
        <Wifi className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <WifiOff className="h-3.5 w-3.5 text-red-500 animate-pulse" />
      )}
      <span
        className={`text-xs font-medium ${
          status.isOnline ? "text-emerald-600" : "text-red-600"
        }`}
      >
        {status.isOnline ? "En línea" : "Sin conexión"}
      </span>
    </div>
  )
}

/**
 * Sync queue badge — shows count of pending items
 */
export function SyncQueueBadge() {
  const pendingItems = useLiveQuery(() => db.syncQueue.toArray())

  if (!pendingItems || pendingItems.length === 0) return null

  const byType = pendingItems.reduce(
    (acc, item) => {
      acc[item.type] = (acc[item.type] || 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  return (
    <Badge
      variant="outline"
      className="gap-1 text-[10px] border-amber-300 bg-amber-50 text-amber-700"
    >
      <Clock className="h-2.5 w-2.5" />
      {pendingItems.length} pendiente{pendingItems.length > 1 ? "s" : ""}
    </Badge>
  )
}

/**
 * Full sync status panel — for settings or debug panel
 */
export function SyncStatusPanel() {
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>(() =>
    getNetworkManager().getStatus()
  )
  const [isSyncing, setIsSyncing] = useState(false)
  const pendingItems = useLiveQuery(() => db.syncQueue.toArray())

  useEffect(() => {
    const nm = getNetworkManager()
    const unsub = nm.onChange((s) => setNetworkStatus(s))
    return unsub
  }, [])

  const handleForceSync = async () => {
    setIsSyncing(true)
    try {
      // Import dynamically to avoid SSR issues
      const mod = await import("@/lib/pwa-background-sync")
      const sync = mod.default.getInstance()
      await sync.forceSync()
    } catch (error) {
      logger.error("Sync error:", error);
    } finally {
      setIsSyncing(false)
    }
  };

  const pending = pendingItems?.length ?? 0
  const byType =
    pendingItems?.reduce(
      (acc, item) => {
        acc[item.type] = (acc[item.type] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    ) ?? {}

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Estado de Sincronización</h3>
        <OnlineStatusPill />
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-3 gap-2">
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <p className="text-lg font-bold">
            {networkStatus.isOnline ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-500 mx-auto" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-500 mx-auto" />
            )}
          </p>
          <p className="text-[10px] text-muted-foreground">
            {networkStatus.isOnline ? "Conectado" : "Desconectado"}
          </p>
        </div>

        <div className="text-center p-2 rounded-lg bg-muted/50">
          <p className="text-lg font-bold text-amber-600">{pending}</p>
          <p className="text-[10px] text-muted-foreground">Pendientes</p>
        </div>

        <div className="text-center p-2 rounded-lg bg-muted/50">
          <p className="text-lg font-bold">{networkStatus.connectionType}</p>
          <p className="text-[10px] text-muted-foreground">Red</p>
        </div>
      </div>

      {/* Pending items by type */}
      {pending > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Cola de sincronización:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(byType).map(([type, count]) => (
              <Badge key={type} variant="secondary" className="text-[10px]">
                {type === "sale" && "Ventas"}
                {type === "expense" && "Gastos"}
                {type === "attendance" && "Asistencia"}
                {type === "installation" && "Instalaciones"}
                {type === "photo" && "Fotos"}
                {![
                  "sale",
                  "expense",
                  "attendance",
                  "installation",
                  "photo",
                ].includes(type) && type}{" "}
                {count}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Force sync button */}
      {networkStatus.isOnline && pending > 0 && (
        <Button
          onClick={handleForceSync}
          disabled={isSyncing}
          variant="outline"
          size="sm"
          className="w-full"
        >
          {isSyncing ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Sincronizar ahora ({pending})
        </Button>
      )}

      {/* Offline warning */}
      {!networkStatus.isOnline && (
        <div className="flex items-start gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs">
          <CloudOff className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Modo sin conexión</p>
            <p className="mt-0.5">
              Las operaciones se guardan localmente y se sincronizarán
              automáticamente cuando vuelva la conexión.
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}
