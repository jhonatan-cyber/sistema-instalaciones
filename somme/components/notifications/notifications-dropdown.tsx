"use client"
import { logger } from "@/lib/server/logger";

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Bell, Check, Trash2, Clock, Calendar, DollarSign, Wrench, AlertCircle, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  type Notification,
  type NotificationsResponse,
} from "@/modules/notifications/interface/api/client"
import { usePWANotifications } from "@/lib/pwa-notifications"
import { useRealtimeNotifications } from "@/lib/use-realtime-notifications"
import { useAuth } from "@/lib/auth-context"
import { useAppBadges } from "@/hooks/use-app-badges"
import { showRealtimeNotificationToast } from "@/lib/notification-toast"

const typeIcons: Record<string, React.ReactNode> = {
  installation: <Wrench className="h-4 w-4 text-blue-500" />,
  sale: <DollarSign className="h-4 w-4 text-green-500" />,
  commission: <DollarSign className="h-4 w-4 text-yellow-500" />,
  payroll: <Calendar className="h-4 w-4 text-purple-500" />,
  system: <AlertCircle className="h-4 w-4 text-gray-500" />,
  quotation: <FileText className="h-4 w-4 text-orange-500" />,
  default: <Bell className="h-4 w-4 text-gray-500" />,
}

const typeLabels: Record<string, string> = {
  installation: "Instalación",
  sale: "Venta",
  commission: "Comisión",
  payroll: "Planilla",
  system: "Sistema",
  quotation: "Cotización",
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "Ahora mismo"
  if (diffMins < 60) return `Hace ${diffMins}m`
  if (diffHours < 24) return `Hace ${diffHours}h`
  if (diffDays < 7) return `Hace ${diffDays}d`
  return date.toLocaleDateString("es-ES")
}

interface NotificationsDropdownProps {
  onNotificationRead?: () => void
}

export function NotificationsDropdown({ onNotificationRead }: NotificationsDropdownProps) {
  const router = useRouter()
  const { user } = useAuth()
  const { subscribeToPush, requestPermission } = usePWANotifications()
  const { notifications: realtimeNotifications } = useRealtimeNotifications(user?.id || null)
  const { increment: incrementBadge, decrement: decrementBadge, set: setBadge, clear: clearBadge } = useAppBadges()
  const shownRealtimeNotificationIds = useRef(new Set<string>())
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)

  // Combine loaded notifications with real-time notifications
  useEffect(() => {
    if (realtimeNotifications.length === 0) return

    const newNotifications = realtimeNotifications.filter((notification) => {
      if (shownRealtimeNotificationIds.current.has(notification.id)) return false
      shownRealtimeNotificationIds.current.add(notification.id)
      return true
    })

    if (newNotifications.length === 0) return

    setNotifications(prev => {
      const existingIds = new Set(prev.map(n => n.id))
      const notificationsToAdd = newNotifications.filter(n => !existingIds.has(n.id))
      if (notificationsToAdd.length === 0) return prev
      return [...notificationsToAdd, ...prev]
    })

    const unreadNotifications = newNotifications.filter((notification) => !notification.read)
    if (unreadNotifications.length > 0) {
      setUnreadCount((count) => count + unreadNotifications.length)
      unreadNotifications.forEach(() => incrementBadge())
    }

    newNotifications.forEach((notification) => {
      showRealtimeNotificationToast(notification, (link) => {
        router.push(link)
        setIsOpen(false)
      })
    })
  }, [realtimeNotifications, incrementBadge, router])

  // Suscribirse a push notifications al montar el componente
  useEffect(() => {
    const initNotifications = async () => {
      // Solo inicializar si hay usuario autenticado
      if (!user) return

      try {
        // Solo verificar permisos, no suscribirse automáticamente
        if (Notification.permission === 'granted' && 'serviceWorker' in navigator) {
          await navigator.serviceWorker.ready
        }
      } catch (error) {
        logger.error("Error checking push notifications:", error)
      }
    }

    initNotifications()
  }, [user])

  const loadNotifications = async () => {
    // No cargar si no hay usuario autenticado
    if (!user) {
      setIsLoading(false)
      return
    }

    try {
      const data = await fetchNotifications()
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
      // Sincronizar badge con el conteo de notificaciones
      if (data.unreadCount > 0) {
        setBadge(data.unreadCount)
      } else {
        clearBadge()
      }
    } catch (error) {
      // Silenciar el error, ya está manejado en fetchNotifications
      setNotifications([])
      setUnreadCount(0)
      clearBadge()
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen && user) {
      loadNotifications()
    }
  }, [isOpen, user])

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.read) {
      await markNotificationAsRead(notification.id)
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n))
      )
      setUnreadCount((prev) => {
        const updated = Math.max(0, prev - 1)
        return updated
      })
      // Side effects FUERA del updater
      decrementBadge()
      onNotificationRead?.()
    }

    if (notification.link) {
      router.push(notification.link)
      setIsOpen(false)
    }
  }

  const handleMarkAllAsRead = async () => {
    await markAllNotificationsAsRead()
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    setUnreadCount(0)
    // Limpiar badge cuando se marcan todas como leídas
    clearBadge()
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    await deleteNotification(id)
    const notification = notifications.find((n) => n.id === id)
    setNotifications((prev) => prev.filter((n) => n.id !== id))
    if (notification && !notification.read) {
      // Side effects FUERA del updater
      setUnreadCount((prev) => Math.max(0, prev - 1))
      decrementBadge()
    }
  }

  // No mostrar el componente si no hay usuario autenticado
  if (!user) {
    return null
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white font-medium animate-pulse">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notificaciones</span>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground"
              onClick={handleMarkAllAsRead}
            >
              <Check className="h-3 w-3 mr-1" />
              Marcar todas como leídas
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {isLoading ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            Cargando...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No hay notificaciones</p>
          </div>
        ) : (
          <ScrollArea className="h-[400px]">
            {notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className={`flex items-start gap-3 p-3 cursor-pointer ${
                  !notification.read ? "bg-muted/50" : ""
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="shrink-0 mt-0.5">
                  {typeIcons[notification.type] || typeIcons.default}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-medium ${
                        !notification.read ? "" : "text-muted-foreground"
                      }`}
                    >
                      {notification.title}
                    </span>
                    {!notification.read && (
                      <span className="shrink-0 h-2 w-2 rounded-full bg-blue-500" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                    {notification.body}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(notification.createdAt)}
                    </span>
                    <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                      {typeLabels[notification.type] || notification.type}
                    </span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 h-6 w-6 opacity-0 group-hover:opacity-100"
                  onClick={(e) => handleDelete(e, notification.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </DropdownMenuItem>
            ))}
          </ScrollArea>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="justify-center text-center cursor-pointer"
          onClick={() => {
            router.push("/notifications")
            setIsOpen(false)
          }}
        >
          Ver todas las notificaciones
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
