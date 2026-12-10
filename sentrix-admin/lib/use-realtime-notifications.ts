"use client"
import { logger } from "@/lib/server/logger";

import { useEffect, useState, useCallback, useRef } from "react"
import { getPusherClient, getUserChannel } from "@/lib/pusher"
import type { Channel } from "pusher-js"
import type Pusher from "pusher-js"


const CONFIG = {
  NOTIFICATIONS_PREFIX: "🔔",
  MAX_NOTIFICATIONS_IN_MEMORY: 100,
  CHANNEL_EVENT: "new-notification",
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY_MS: 1000,
} as const

const notificationPrefix = `${CONFIG.NOTIFICATIONS_PREFIX} RealtimeNotifications`






export interface RealtimeNotification {
  id: string
  userId: string
  title: string
  body: string
  type: string
  link?: string
  data?: unknown
  read: boolean
  createdAt: string
}




export interface UseRealtimeNotificationsState {
  notifications: RealtimeNotification[]
  unreadCount: number
  isConnected: boolean
  error: string | null
}




export interface UseRealtimeNotificationsReturn extends UseRealtimeNotificationsState {
  addNotification: (notification: RealtimeNotification) => void
  markAsRead: (notificationId: string) => void
  markAllAsRead: () => void
  clearNotifications: () => void
  removeNotification: (notificationId: string) => void
}









function validateNotification(notification: unknown): notification is RealtimeNotification {
  if (!notification || typeof notification !== "object") return false

  const n = notification as Record<string, unknown>
  return (
    typeof n.id === "string" &&
    typeof n.userId === "string" &&
    typeof n.title === "string" &&
    typeof n.body === "string" &&
    typeof n.type === "string" &&
    typeof n.read === "boolean" &&
    typeof n.createdAt === "string"
  )
}








function limitNotifications(
  notifications: RealtimeNotification[],
  maxSize: number
): RealtimeNotification[] {
  if (notifications.length <= maxSize) return notifications
  logger.warn(
    `${notificationPrefix} Número de notificaciones (${notifications.length}) exceede máximo (${maxSize}), limitando...`
  )
  return notifications.slice(0, maxSize)
}





















export function useRealtimeNotifications(userId: string | null): UseRealtimeNotificationsReturn {
  const [notifications, setNotifications] = useState<RealtimeNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)


  const retryCountRef = useRef(0)
  const channelRef = useRef<Channel | null>(null)
  const pusherRef = useRef<Pusher | null>(null)
  const [retryKey, setRetryKey] = useState(0)





  const addNotification = useCallback((notification: RealtimeNotification) => {
    try {
      if (!validateNotification(notification)) {
        logger.warn(`${notificationPrefix} Notificación inválida recibida:`, notification)
        return
      }

      setNotifications((prev) => {
        const updated = [notification, ...prev]
        return limitNotifications(updated, CONFIG.MAX_NOTIFICATIONS_IN_MEMORY)
      })

      setUnreadCount((prev) => prev + 1)
      setError(null)
    } catch (err) {
      logger.error(`${notificationPrefix} Error añadiendo notificación:`, err)
      setError("Error al añadir notificación")
    }
  }, [])





  const markAsRead = useCallback((notificationId: string) => {
    try {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch (err) {
      logger.error(`${notificationPrefix} Error marcando notificación como leída:`, err)
    }
  }, [])





  const markAllAsRead = useCallback(() => {
    try {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      setUnreadCount(0)
    } catch (err) {
      logger.error(`${notificationPrefix} Error marcando todas como leídas:`, err)
    }
  }, [])





  const removeNotification = useCallback((notificationId: string) => {
    try {
      setNotifications((prev) => {
        const wasUnread = prev.find((n) => n.id === notificationId)?.read === false
        if (wasUnread) {
          setUnreadCount((count) => Math.max(0, count - 1))
        }
        return prev.filter((n) => n.id !== notificationId)
      })
    } catch (err) {
      logger.error(`${notificationPrefix} Error eliminando notificación:`, err)
    }
  }, [])





  const clearNotifications = useCallback(() => {
    try {
      setNotifications([])
      setUnreadCount(0)
    } catch (err) {
      logger.error(`${notificationPrefix} Error limpiando notificaciones:`, err)
    }
  }, [])




  useEffect(() => {
    if (!userId) {
      setIsConnected(false)
      return
    }

    try {
      const pusher = getPusherClient()
      if (!pusher) {
        throw new Error("Pusher client no disponible")
      }

      pusherRef.current = pusher
      const channelName = getUserChannel(userId)


      const channel = pusher.subscribe(channelName)
      channelRef.current = channel


      channel.bind(CONFIG.CHANNEL_EVENT, (data: unknown) => {
        addNotification(data as RealtimeNotification)
      })


      channel.bind("pusher:subscription_succeeded", () => {
        setIsConnected(true)
        setError(null)
        retryCountRef.current = 0
      })

      channel.bind("pusher:subscription_error", (status: unknown) => {
        logger.error(`${notificationPrefix} Error de suscripción:`, status)
        setIsConnected(false)
        setError("Error de conexión con Pusher")
      })


      return () => {
        try {
          pusher.unsubscribe(channelName)
          setIsConnected(false)
        } catch (err) {
          logger.error(`${notificationPrefix} Error desuscribiendo:`, err)
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido"
      logger.error(`${notificationPrefix} Error en setup:`, err)
      setError(errorMessage)
      setIsConnected(false)


      if (retryCountRef.current < CONFIG.RETRY_ATTEMPTS) {
        retryCountRef.current++
        const timeout = setTimeout(() => {
          setRetryKey((k) => k + 1)
        }, CONFIG.RETRY_DELAY_MS)

        return () => clearTimeout(timeout)
      }
    }
  }, [userId, addNotification, retryKey])

  return {
    notifications,
    unreadCount,
    isConnected,
    error,
    addNotification,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    removeNotification,
  }
}
