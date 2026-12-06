import { logger } from "@/lib/server/logger";
/**
 * Client-side notification API helpers
 * Migrated from lib/notifications.ts
 *
 * Funciones del lado del cliente para interactuar con la API de notificaciones.
 * Los componentes "use client" importan estas funciones para leer/crear notificaciones.
 */
import { apiFetchJson } from "@/lib/api-config"

export interface Notification {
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

export interface NotificationsResponse {
  notifications: Notification[]
  unreadCount: number
}

export async function fetchNotifications(): Promise<NotificationsResponse> {
  try {
    const response = await apiFetchJson<NotificationsResponse>("/api/notifications")
    return response
  } catch (error) {
    // Silenciar el error y retornar valores por defecto
    // Esto evita que se muestre en consola cuando el usuario no está autenticado
    return { notifications: [], unreadCount: 0 }
  }
}

export async function markNotificationAsRead(id: string): Promise<void> {
  try {
    await apiFetchJson(`/api/notifications/${id}`, {
      method: "POST",
    })
  } catch (error) {
    logger.error("Error marking notification as read:", error)
  }
}

export async function markAllNotificationsAsRead(): Promise<void> {
  try {
    await apiFetchJson("/api/notifications/read-all", {
      method: "POST",
    })
  } catch (error) {
    logger.error("Error marking all notifications as read:", error)
  }
}

export async function deleteNotification(id: string): Promise<void> {
  try {
    await apiFetchJson(`/api/notifications/${id}`, {
      method: "DELETE",
    })
  } catch (error) {
    logger.error("Error deleting notification:", error)
  }
}

export async function createNotification(data: {
  userId: string
  title: string
  body: string
  type: string
  link?: string
  data?: unknown
}): Promise<void> {
  try {
    await apiFetchJson("/api/notifications", {
      method: "POST",
      body: JSON.stringify(data),
    })
  } catch (error) {
    logger.error("Error creating notification:", error)
  }
}

export async function createNotificationsToRole(roleName: string, data: {
  title: string
  body: string
  type: string
  link?: string
  data?: unknown
}): Promise<void> {
  try {
    await apiFetchJson("/api/notifications/by-role", {
      method: "POST",
      body: JSON.stringify({ roleName, ...data }),
    })
  } catch (error) {
    logger.error("Error creating notifications to role:", error)
  }
}
