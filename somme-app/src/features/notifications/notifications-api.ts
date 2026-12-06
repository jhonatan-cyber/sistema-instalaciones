import { apiRequest } from "../../lib/api-client"

export type MobileNotification = {
  id: string
  title: string
  body: string
  type: string
  link: string | null
  read: boolean
  createdAt: string
}

export type MobileNotificationsResponse = {
  notifications: MobileNotification[]
  total: number
  unreadCount: number
}

type NotificationQuery = {
  limit?: number
  offset?: number
  unreadOnly?: boolean
}

function normalizeNotification(value: unknown): MobileNotification | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  if (typeof record.id !== "string") return null
  return {
    id: record.id,
    title: typeof record.title === "string" ? record.title : "Notificación",
    body: typeof record.body === "string" ? record.body : "",
    type: typeof record.type === "string" ? record.type : "system",
    link: typeof record.link === "string" ? record.link : null,
    read: record.read === true,
    createdAt: typeof record.createdAt === "string" ? record.createdAt : "",
  }
}

export async function getMobileNotifications(
  token: string,
  query: NotificationQuery = {},
): Promise<MobileNotificationsResponse> {
  const limit = Math.max(1, Math.min(50, Math.trunc(query.limit ?? 30)))
  const offset = Math.max(0, Math.trunc(query.offset ?? 0))
  const search = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  if (query.unreadOnly) search.set("unreadOnly", "true")

  const response = await apiRequest<unknown>(`/api/notifications?${search.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    return { notifications: [], total: 0, unreadCount: 0 }
  }

  const payload = response as Record<string, unknown>
  const notifications = Array.isArray(payload.notifications)
    ? payload.notifications.map(normalizeNotification).filter((item): item is MobileNotification => item !== null)
    : []
  return {
    notifications,
    total: typeof payload.total === "number" && Number.isFinite(payload.total) ? Math.max(0, payload.total) : notifications.length,
    unreadCount: typeof payload.unreadCount === "number" && Number.isFinite(payload.unreadCount)
      ? Math.max(0, payload.unreadCount)
      : notifications.filter((notification) => !notification.read).length,
  }
}

export function markMobileNotificationAsRead(token: string, notificationId: string): Promise<unknown> {
  return apiRequest(`/api/notifications/${encodeURIComponent(notificationId)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function markAllMobileNotificationsAsRead(token: string): Promise<unknown> {
  return apiRequest("/api/notifications/read-all", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function deleteMobileNotification(token: string, notificationId: string): Promise<unknown> {
  return apiRequest(`/api/notifications/${encodeURIComponent(notificationId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  })
}