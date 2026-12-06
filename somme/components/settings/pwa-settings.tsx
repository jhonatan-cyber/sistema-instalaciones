"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PWASyncStatus } from "@/components/pwa/pwa-sync-status"
import { PWAPushToggle } from "@/components/pwa/pwa-push-toggle"
import { AutoNotificationsSettings } from "@/components/settings/auto-notifications-settings"
import { Bell, Wifi } from "lucide-react"

export function PWASettings() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wifi className="h-5 w-5" />
            Sincronizacion y estado offline
          </CardTitle>
          <CardDescription>
            Gestiona la sincronizacion de datos y el estado de conexion.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PWASyncStatus />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notificaciones push
          </CardTitle>
          <CardDescription>
            Recibe alertas incluso cuando la aplicacion esta cerrada.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border bg-muted/20 p-4">
            <div>
              <p className="font-medium">Estado de suscripcion</p>
              <p className="text-sm text-muted-foreground">
                Activa las notificaciones para recibir actualizaciones importantes.
              </p>
            </div>
            <PWAPushToggle />
          </div>
        </CardContent>
      </Card>

      <AutoNotificationsSettings />
    </div>
  )
}
