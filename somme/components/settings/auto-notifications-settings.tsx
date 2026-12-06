"use client"

import { useState, useEffect } from "react"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Bell, BellOff, RefreshCw } from "lucide-react"
import { useNotificationStatus } from "@/hooks/use-notification-status"
import { useAutoNotifications } from "@/hooks/use-auto-notifications"

export function AutoNotificationsSettings() {
  const { status, refresh } = useNotificationStatus()
  const [autoEnabled, setAutoEnabled] = useState(false)
  const { manualActivation, isAttempting, attempts, maxRetries } = useAutoNotifications({
    enabled: autoEnabled,
  })

  useEffect(() => {
    const saved = localStorage.getItem("auto-notifications-enabled")
    if (saved !== null) {
      setAutoEnabled(saved === "true")
    }
  }, [])

  const handleToggleAuto = (enabled: boolean) => {
    setAutoEnabled(enabled)
    localStorage.setItem("auto-notifications-enabled", enabled.toString())
  }

  const handleManualActivation = async () => {
    await manualActivation()
    refresh()
  }

  const getStatusInfo = () => {
    if (status.permission === "denied") {
      return {
        icon: BellOff,
        color: "text-red-500",
        status: "Bloqueadas",
        description:
          "Las notificaciones fueron denegadas. Puedes habilitarlas desde la configuracion del navegador.",
      }
    }

    if (status.isActive) {
      return {
        icon: Bell,
        color: "text-green-500",
        status: "Activas",
        description: "Las notificaciones push estan funcionando correctamente.",
      }
    }

    return {
      icon: BellOff,
      color: "text-yellow-500",
      status: "Inactivas",
      description: "Las notificaciones no estan configuradas.",
    }
  }

  const statusInfo = getStatusInfo()
  const IconComponent = statusInfo.icon

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Notificaciones push
        </CardTitle>
        <CardDescription>
          Configura como y cuando activar las notificaciones push.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-3 rounded-lg border p-3">
          <IconComponent className={`h-5 w-5 ${statusInfo.color}`} />
          <div className="flex-1">
            <p className="font-medium">{statusInfo.status}</p>
            <p className="text-sm text-muted-foreground">{statusInfo.description}</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="auto-notifications">Activacion automatica</Label>
              <p className="text-sm text-muted-foreground">
                Intenta activar notificaciones automaticamente sin mostrar modal.
              </p>
            </div>
            <Switch
              id="auto-notifications"
              checked={autoEnabled}
              onCheckedChange={handleToggleAuto}
            />
          </div>

          {autoEnabled ? (
            <div className="ml-4 rounded-lg bg-muted/50 p-3 text-sm">
              <p className="text-muted-foreground">
                Las notificaciones se activaran automaticamente 5 segundos despues de iniciar sesion.
                Si falla, se mostrara el modal de activacion manual.
              </p>
              {attempts > 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Intentos realizados: {attempts}/{maxRetries}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {!status.isActive && status.permission !== "denied" ? (
          <div className="space-y-3">
            <Label>Activacion manual</Label>
            <Button
              onClick={handleManualActivation}
              disabled={isAttempting}
              className="w-full rounded-full"
              variant="outline"
            >
              {isAttempting ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Activando...
                </>
              ) : (
                <>
                  <Bell className="mr-2 h-4 w-4" />
                  Activar notificaciones ahora
                </>
              )}
            </Button>
          </div>
        ) : null}

        <div className="space-y-1 text-xs text-muted-foreground">
          <p>- Recibiras alertas sobre eventos importantes</p>
          <p>- Funcionan incluso cuando la aplicacion esta cerrada</p>
          <p>- Puedes desactivarlas desde la configuracion del navegador</p>
        </div>
      </CardContent>
    </Card>
  )
}
