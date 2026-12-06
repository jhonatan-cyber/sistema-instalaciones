"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Wifi, WifiOff, Clock, CheckCircle, AlertCircle, RefreshCw } from "lucide-react"
import { useLiveQuery } from "dexie-react-hooks"
import { db, pwaDB } from "@/lib/pwa-db"
import { usePWABackgroundSync } from "@/lib/pwa-background-sync"
import { usePWANotifications } from "@/lib/pwa-notifications"

export function PWASyncStatus() {
  const { forceSync, cleanOldItems } = usePWABackgroundSync()
  const { sendNotification } = usePWANotifications()
  const [isOnline, setIsOnline] = useState(true)
  const [isForceSync, setIsForceSync] = useState(false)
  const [persistentStorage, setPersistentStorage] = useState<{ persisted: boolean; quota?: { usage?: number } } | null>(null)

  const syncItems = useLiveQuery(() => db.syncQueue.toArray()) || []
  const pendingItems = syncItems.length

  const itemsByType = syncItems.reduce((acc, item) => {
    acc[item.type] = (acc[item.type] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const oldestItem = [...syncItems].sort((a, b) => a.timestamp - b.timestamp)[0]

  useEffect(() => {
    pwaDB.requestPersistentStorage().then((status) => {
      setPersistentStorage(status)
    })

    const updateOnlineStatus = () => setIsOnline(navigator.onLine)
    window.addEventListener("online", updateOnlineStatus)
    window.addEventListener("offline", updateOnlineStatus)
    updateOnlineStatus()

    return () => {
      window.removeEventListener("online", updateOnlineStatus)
      window.removeEventListener("offline", updateOnlineStatus)
    }
  }, [])

  const handleForceSync = async () => {
    setIsForceSync(true)
    try {
      await forceSync()
      await sendNotification({
        title: "Sincronizacion completada",
        body: "Todos los datos pendientes han sido sincronizados",
        tag: "sync-completed",
      })
    } catch {
      await sendNotification({
        title: "Error de sincronizacion",
        body: "No se pudieron sincronizar algunos datos",
        tag: "sync-error",
      })
    } finally {
      setIsForceSync(false)
    }
  }

  const getSyncStatusColor = () => {
    if (!isOnline) return "destructive"
    if (pendingItems === 0) return "default"
    return "secondary"
  }

  const getSyncStatusText = () => {
    if (!isOnline) return "Sin conexion"
    if (pendingItems === 0) return "Sincronizado"
    return `${pendingItems} pendientes`
  }

  const getSyncIcon = () => {
    if (!isOnline) return <WifiOff className="h-4 w-4" />
    if (pendingItems === 0) return <CheckCircle className="h-4 w-4" />
    return <Clock className="h-4 w-4" />
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Badge variant={getSyncStatusColor()} className="flex items-center gap-1">
          {getSyncIcon()}
          {getSyncStatusText()}
        </Badge>

        {pendingItems > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={handleForceSync}
            disabled={!isOnline || isForceSync}
            className="flex items-center gap-1 rounded-full"
          >
            <RefreshCw className={`h-3 w-3 ${isForceSync ? "animate-spin" : ""}`} />
            Sincronizar
          </Button>
        ) : null}
      </div>

      {pendingItems > 0 ? (
        <Card className="border-orange-200 bg-orange-50/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-orange-600" />
                <CardTitle className="text-base">Datos pendientes de sincronizacion</CardTitle>
              </div>
              <Button variant="ghost" size="sm" onClick={cleanOldItems} className="text-xs rounded-full">
                Limpiar antiguos
              </Button>
            </div>
            <CardDescription>
              {isOnline
                ? "Se sincronizaran automaticamente cuando sea posible"
                : "Se sincronizaran cuando vuelva la conexion"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Elementos pendientes</span>
                <span className="font-medium">{pendingItems}</span>
              </div>
              <Progress value={isOnline ? 75 : 25} className="h-2" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {Object.entries(itemsByType).map(([type, count]) => (
                <div key={type} className="flex justify-between text-sm">
                  <span className="capitalize">{type}:</span>
                  <Badge variant="outline" className="text-xs">
                    {count}
                  </Badge>
                </div>
              ))}
            </div>

            {oldestItem ? (
              <div className="border-t pt-2 text-xs text-muted-foreground">
                Mas antiguo: {oldestItem.type} - {new Date(oldestItem.timestamp).toLocaleString()}
              </div>
            ) : null}

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleForceSync}
                disabled={!isOnline || isForceSync}
                className="flex-1 rounded-full"
              >
                {isForceSync ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    Sincronizando...
                  </>
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Forzar sincronizacion
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          {isOnline ? (
            <>
              <Wifi className="h-3 w-3 text-green-600" />
              <span>Conectado</span>
            </>
          ) : (
            <>
              <WifiOff className="h-3 w-3 text-red-600" />
              <span>Sin conexion</span>
            </>
          )}
        </div>

        {persistentStorage ? (
          <div
            className="flex items-center gap-1"
            title={
              persistentStorage.persisted
                ? "Almacenamiento persistente activo"
                : "Almacenamiento temporal (riesgo de limpieza automatica)"
            }
          >
            <span
              className={`h-2 w-2 rounded-full ${persistentStorage.persisted ? "bg-green-500" : "bg-yellow-500"}`}
            />
            <span>{persistentStorage.persisted ? "Persistente" : "Temporal"}</span>
            {persistentStorage.quota?.usage ? (
              <span className="ml-1 text-[10px] opacity-70">
                ({(persistentStorage.quota.usage / 1024 / 1024).toFixed(1)}MB)
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
