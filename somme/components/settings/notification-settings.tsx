"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, Bell, Info, Monitor, Package, ShoppingCart, Smartphone, Users } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { usePWANotifications } from "@/lib/pwa-notifications"
import { useAuth } from "@/lib/auth-context"

const STORAGE_KEY = "notificationSettings"

type NotificationSettingsState = {
  desktopEnabled: boolean
  desktopSound: boolean
  desktopPosition: "top-right" | "top-left" | "bottom-right" | "bottom-left"
  desktopDuration: number
  pushEnabled: boolean
  pushQuietHours: boolean
  pushQuietStart: string
  pushQuietEnd: string
  notifications: {
    sales: boolean
    installations: boolean
    purchases: boolean
    inventory: boolean
    clients: boolean
    reports: boolean
    system: boolean
    security: boolean
  }
}

const INSTALLER_ALLOWED_KEYS: Array<
  keyof NotificationSettingsState["notifications"]
> = ["installations", "system", "security"]

const INSTALLER_HIDDEN_KEYS: Array<
  keyof NotificationSettingsState["notifications"]
> = ["sales", "purchases", "clients", "inventory", "reports"]

const DEFAULT_SETTINGS: NotificationSettingsState = {
  desktopEnabled: true,
  desktopSound: true,
  desktopPosition: "top-right",
  desktopDuration: 5,
  pushEnabled: false,
  pushQuietHours: false,
  pushQuietStart: "22:00",
  pushQuietEnd: "08:00",
  notifications: {
    sales: true,
    installations: true,
    purchases: true,
    inventory: true,
    clients: false,
    reports: false,
    system: true,
    security: true,
  },
}

function loadSettings(): NotificationSettingsState {
  if (typeof window === "undefined") return DEFAULT_SETTINGS

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS

    const parsed = JSON.parse(raw) as Partial<NotificationSettingsState>
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        ...(parsed.notifications || {}),
      },
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function NotificationSettings() {
  const { requestPermission, subscribeToPush } = usePWANotifications()
  const { user } = useAuth()
  const [isSaving, setIsSaving] = useState(false)
  const [settings, setSettings] = useState<NotificationSettingsState>(DEFAULT_SETTINGS)

  const resolveRoleText = () => {
    const roleValue = user?.role as unknown
    if (typeof roleValue === "string") return roleValue.toLowerCase()
    if (roleValue && typeof roleValue === "object") {
      const roleName = (roleValue as { name?: string }).name
      if (typeof roleName === "string") return roleName.toLowerCase()
    }

    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("currentUser")
        if (raw) {
          const parsed = JSON.parse(raw) as { role?: unknown }
          if (typeof parsed.role === "string") {
            return parsed.role.toLowerCase()
          }
          if (parsed.role && typeof parsed.role === "object") {
            const roleName = (parsed.role as { name?: string }).name
            if (typeof roleName === "string") return roleName.toLowerCase()
          }
        }
      } catch {
        // noop
      }
    }

    return ""
  }

  const role = resolveRoleText()
  const isInstallerRole =
    role.includes("instalador") ||
    role.includes("installer") ||
    role.includes("tecnico") ||
    role.includes("técnico")

  useEffect(() => {
    const loaded = loadSettings()

    if (isInstallerRole) {
      setSettings({
        ...loaded,
        notifications: {
          ...loaded.notifications,
          installations: true,
          system: true,
          security: true,
          sales: false,
          purchases: false,
          inventory: false,
          clients: false,
          reports: false,
        },
      })
      return
    }

    setSettings(loaded)
  }, [isInstallerRole])

  const updateSetting = <K extends keyof NotificationSettingsState>(key: K, value: NotificationSettingsState[K]) => {
    setSettings((previous) => ({ ...previous, [key]: value }))
  }

  const updateNotificationType = (key: keyof NotificationSettingsState["notifications"], checked: boolean) => {
    setSettings((previous) => ({
      ...previous,
      notifications: {
        ...previous.notifications,
        [key]: checked,
      },
    }))
  }

  const handleSaveSettings = async () => {
    setIsSaving(true)
    try {
      const settingsToPersist = isInstallerRole
        ? {
            ...settings,
            notifications: {
              ...settings.notifications,
              installations: true,
              system: true,
              security: true,
              sales: false,
              purchases: false,
              clients: false,
              inventory: false,
              reports: false,
            },
          }
        : settings

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settingsToPersist))

      if (settings.desktopEnabled) {
        const permission = await requestPermission()
        if (permission !== "granted") {
          toast.warning("Permiso pendiente", {
            description: "Activa notificaciones del navegador para recibir alertas.",
          })
        }
      }

      if (settings.pushEnabled) {
        let subscribed = false
        try {
          subscribed = await subscribeToPush()
        } catch (subscribeError) {
          const message =
            subscribeError instanceof Error
              ? subscribeError.message
              : "Error desconocido al suscribirse a push."
          toast.error("Error de suscripción push", {
            description: message,
          })
        }

        if (!subscribed) {
          toast.warning("Push no activado", {
            description: "No se pudo completar la suscripcion push. Revisa permisos o VAPID.",
          })
        }
      }

      toast.success("Notificaciones configuradas", {
        description: "Tus preferencias se guardaron correctamente.",
      })
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Error desconocido"
      toast.error("Error al guardar notificaciones", {
        description: message,
      })
    } finally {
      setIsSaving(false)
    }
  }

  useEffect(() => {
    const onSaveAll = () => {
      void handleSaveSettings()
    }
    window.addEventListener("settings-save-all", onSaveAll)
    return () => window.removeEventListener("settings-save-all", onSaveAll)
  })

  const handleResetSettings = () => {
    setSettings(DEFAULT_SETTINGS)
    window.localStorage.removeItem(STORAGE_KEY)
    toast.success("Notificaciones restablecidas")
  }

  const handleTestNotification = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Tu navegador no soporta notificaciones")
      return
    }

    if (!settings.desktopEnabled) {
      toast.error("Activa notificaciones de escritorio para probar")
      return
    }

    const permission = await requestPermission()
    if (permission !== "granted") {
      toast.error("Debes permitir notificaciones en el navegador")
      return
    }

    const notification = new Notification("Prueba de notificacion", {
      body: "Esta es una notificacion de prueba del sistema.",
      icon: "/icons/manifest-icon-192.maskable.png",
      badge: "/icons/favicon-196.png",
      tag: "test-notification",
      silent: !settings.desktopSound,
      requireInteraction: false,
      data: { position: settings.desktopPosition },
    })

    window.setTimeout(() => {
      notification.close()
    }, Math.max(1, settings.desktopDuration) * 1000)

    toast.success("Notificacion enviada")
  }

  const notificationTypes: Array<{ key: keyof NotificationSettingsState["notifications"]; label: string; description: string; icon: typeof Bell }> = [
    { key: "sales", label: "Ventas", description: "Nuevas ventas y actualizaciones", icon: ShoppingCart },
    { key: "installations", label: "Instalaciones", description: "Asignaciones y cambios de instalación", icon: Bell },
    { key: "purchases", label: "Compras", description: "Nuevas compras y proveedores", icon: Package },
    { key: "inventory", label: "Inventario", description: "Alertas de stock y movimientos", icon: Package },
    { key: "clients", label: "Clientes", description: "Nuevos clientes y actualizaciones", icon: Users },
    { key: "reports", label: "Reportes", description: "Reportes generados y listos", icon: Info },
    { key: "system", label: "Sistema", description: "Mantenimiento y actualizaciones", icon: Info },
    { key: "security", label: "Seguridad", description: "Alertas de seguridad y accesos", icon: AlertTriangle },
  ]

  const visibleNotificationTypes = isInstallerRole
    ? notificationTypes.filter((item) =>
        INSTALLER_ALLOWED_KEYS.includes(item.key),
      )
    : notificationTypes

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Monitor className="h-5 w-5" />
            Notificaciones de escritorio
          </CardTitle>
          <CardDescription>Configura las notificaciones emergentes del navegador.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-950">
            <div className="flex items-start gap-2 text-sm">
              <Info className="mt-0.5 h-4 w-4 text-blue-600 dark:text-blue-300" />
              <p className="text-blue-800 dark:text-blue-200">
                La posicion final puede variar segun el navegador y sistema operativo.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="desktopEnabled">Notificaciones de escritorio</Label>
                <p className="text-sm text-muted-foreground">Mostrar notificaciones en el navegador.</p>
              </div>
              <Switch
                id="desktopEnabled"
                checked={settings.desktopEnabled}
                onCheckedChange={(checked) => updateSetting("desktopEnabled", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="desktopSound">Sonido</Label>
                <p className="text-sm text-muted-foreground">Reproducir sonido al recibir notificaciones.</p>
              </div>
              <Switch
                id="desktopSound"
                checked={settings.desktopSound}
                onCheckedChange={(checked) => updateSetting("desktopSound", checked)}
                disabled={!settings.desktopEnabled}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="desktopPosition">Posicion</Label>
              <Select
                value={settings.desktopPosition}
                onValueChange={(value) => updateSetting("desktopPosition", value as NotificationSettingsState["desktopPosition"])}
                disabled={!settings.desktopEnabled}
              >
                <SelectTrigger id="desktopPosition" className="rounded-full">
                  <SelectValue placeholder="Selecciona posicion" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="top-right">Superior derecha</SelectItem>
                  <SelectItem value="top-left">Superior izquierda</SelectItem>
                  <SelectItem value="bottom-right">Inferior derecha</SelectItem>
                  <SelectItem value="bottom-left">Inferior izquierda</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="desktopDuration">Duracion (segundos)</Label>
              <div className="px-2">
                <Slider
                  value={[settings.desktopDuration]}
                  onValueChange={([value]) => updateSetting("desktopDuration", value)}
                  max={10}
                  min={1}
                  step={1}
                  disabled={!settings.desktopEnabled}
                  className="w-full"
                />
                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                  <span>1s</span>
                  <span>{settings.desktopDuration}s</span>
                  <span>10s</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5" />
            Notificaciones push
          </CardTitle>
          <CardDescription>Activa o desactiva push para navegador/dispositivo.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="pushEnabled">Push habilitado</Label>
              <p className="text-sm text-muted-foreground">Recibir push en dispositivos suscritos.</p>
            </div>
            <Switch
              id="pushEnabled"
              checked={settings.pushEnabled}
              onCheckedChange={(checked) => updateSetting("pushEnabled", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="pushQuietHours">Horario silencioso</Label>
              <p className="text-sm text-muted-foreground">No molestar durante horas especificas.</p>
            </div>
            <Switch
              id="pushQuietHours"
              checked={settings.pushQuietHours}
              onCheckedChange={(checked) => updateSetting("pushQuietHours", checked)}
              disabled={!settings.pushEnabled}
            />
          </div>

          {settings.pushEnabled && settings.pushQuietHours ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="pushQuietStart">Inicio</Label>
                <Select
                  value={settings.pushQuietStart}
                  onValueChange={(value) => updateSetting("pushQuietStart", value)}
                >
                  <SelectTrigger id="pushQuietStart" className="rounded-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 24 }, (_, i) => {
                      const hour = `${i}`.padStart(2, "0")
                      return (
                        <SelectItem key={hour} value={`${hour}:00`}>
                          {hour}:00
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pushQuietEnd">Fin</Label>
                <Select
                  value={settings.pushQuietEnd}
                  onValueChange={(value) => updateSetting("pushQuietEnd", value)}
                >
                  <SelectTrigger id="pushQuietEnd" className="rounded-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 24 }, (_, i) => {
                      const hour = `${i}`.padStart(2, "0")
                      return (
                        <SelectItem key={hour} value={`${hour}:00`}>
                          {hour}:00
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Tipos de notificaciones
          </CardTitle>
          <CardDescription>Selecciona que notificaciones deseas recibir.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleNotificationTypes.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.key} className="flex items-start justify-between rounded-lg border p-4">
                  <div className="flex items-start gap-3">
                    <Icon className="mt-0.5 h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">{item.label}</p>
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                    </div>
                  </div>
                  <Switch
                    checked={settings.notifications[item.key]}
                    onCheckedChange={(checked) => updateNotificationType(item.key, checked)}
                  />
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" className="rounded-full" onClick={handleResetSettings}>
          Restablecer
        </Button>
        <Button variant="outline" className="rounded-full" onClick={handleTestNotification} disabled={!settings.desktopEnabled}>
          <Bell className="mr-2 h-4 w-4" />
          Probar notificacion
        </Button>
        <Button onClick={handleSaveSettings} disabled={isSaving} className="rounded-full">
          {isSaving ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Guardando...
            </>
          ) : (
            <>
              <Bell className="mr-2 h-4 w-4" />
              Guardar configuracion
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
