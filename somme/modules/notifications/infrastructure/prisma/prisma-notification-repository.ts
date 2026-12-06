import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"
import { sendPushNotification } from "@/lib/push-notifications-server"
import { getUserChannel, pusherServer } from "@/lib/pusher"
import type {
  NotificationInput,
  NotificationListParams,
  PushDispatchInput,
  PushDispatchResult,
  PushSubscriptionInput,
  PushSubscriptionResult,
  TestNotificationResult,
} from "../../domain/notification"
import type {
  ListNotificationRepository,
  GetNotificationRepository,
  CreateNotificationRepository,
  MarkReadRepository,
  MarkAllAsReadRepository,
  DeleteNotificationRepository,
  NotificationResponse,
  NotificationListResponse,
  RegisterPushSubscriptionRepository,
  SendDirectPushRepository,
  SendTestNotificationRepository,
} from "../../application/ports/notification-repository"

function transformNotification(notification: unknown): NotificationResponse {
  const n = notification as {
    id: string
    userId: string
    title: string
    body: string
    type: string
    link: string | null
    data: Prisma.JsonValue
    read: boolean
    createdAt: Date
  }
  return {
    id: n.id,
    userId: n.userId,
    title: n.title,
    body: n.body,
    type: n.type,
    link: n.link,
    data: n.data as Record<string, unknown> | null,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
  }
}

export class PrismaListNotificationRepository implements ListNotificationRepository {
  async list(params: NotificationListParams): Promise<NotificationListResponse> {
    const { userId, limit, offset, unreadOnly } = params
    const where: Record<string, unknown> = { userId }
    if (unreadOnly) {
      where.read = false
    }

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId, read: false },
      }),
    ])

    return {
      notifications: notifications.map(transformNotification),
      total,
      unreadCount,
    }
  }
}

export class PrismaGetNotificationRepository implements GetNotificationRepository {
  async getById(id: string): Promise<NotificationResponse | null> {
    const notification = await prisma.notification.findUnique({
      where: { id },
    })
    if (!notification) return null
    return transformNotification(notification)
  }
}

export class PrismaCreateNotificationRepository implements CreateNotificationRepository {
  async create(input: NotificationInput): Promise<NotificationResponse> {
    // Create the notification in the database
    const notification = await prisma.notification.create({
      data: {
        userId: input.userId,
        title: input.title,
        body: input.body,
        type: input.type,
        link: input.link ?? null,
        data: (input.data ?? null) as Prisma.NullableJsonNullValueInput | Prisma.InputJsonValue,
      },
    })

    // Emit realtime event FIRST so the badge updates even if push fails
    try {
      await pusherServer.trigger(getUserChannel(input.userId), "new-notification", {
        id: notification.id,
        userId: input.userId,
        title: input.title,
        body: input.body,
        type: input.type,
        link: input.link ?? null,
        data: input.data ?? null,
        read: false,
        createdAt: notification.createdAt.toISOString(),
      })
    } catch {
      // Non-blocking: DB notification is the authoritative source.
    }

    // Send push notification as side effect (best-effort, non-blocking)
    await sendPushNotification(input.userId, {
      title: input.title,
      body: input.body,
      url: input.link || "/notifications",
      icon: "/icons/manifest-icon-192.maskable.png",
      tag: `notification-${notification.id}`,
      vibrate: [200, 100, 200, 100, 200],
      silent: false,
      requireInteraction: input.type.startsWith("installation"),
      data: {
        notificationId: notification.id,
        type: input.type,
        ...(input.data || {}),
      },
    }).catch(() => {})

    return transformNotification(notification)
  }
}

export class PrismaMarkReadRepository implements MarkReadRepository {
  async markAsRead(id: string, userId: string): Promise<void> {
    // Check if notification exists and belongs to user
    const notification = await prisma.notification.findUnique({
      where: { id },
    })

    if (!notification) {
      throw new Error("Notificación no encontrada")
    }

    if (notification.userId !== userId) {
      throw new Error("No autorizado")
    }

    await prisma.notification.update({
      where: { id },
      data: { read: true },
    })
  }
}

export class PrismaMarkAllAsReadRepository implements MarkAllAsReadRepository {
  async markAllAsRead(userId: string): Promise<void> {
    await prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    })
  }
}

export class PrismaDeleteNotificationRepository implements DeleteNotificationRepository {
  async delete(id: string, userId: string): Promise<void> {
    // Check if notification exists and belongs to user
    const notification = await prisma.notification.findUnique({
      where: { id },
    })

    if (!notification) {
      throw new Error("Notificación no encontrada")
    }

    if (notification.userId !== userId) {
      throw new Error("No autorizado")
    }

    await prisma.notification.delete({
      where: { id },
    })
  }
}

export class PrismaRegisterPushSubscriptionRepository
  implements RegisterPushSubscriptionRepository
{
  async registerPushSubscription(
    input: PushSubscriptionInput,
  ): Promise<PushSubscriptionResult> {
    const result = await prisma.pushSubscription.upsert({
      where: { endpoint: input.endpoint },
      update: {
        userId: input.userId,
        p256dh: input.p256dh,
        auth: input.auth,
        updatedAt: new Date(),
      },
      create: {
        userId: input.userId,
        endpoint: input.endpoint,
        p256dh: input.p256dh,
        auth: input.auth,
      },
    })

    return { id: result.id }
  }
}

export class PrismaSendDirectPushRepository implements SendDirectPushRepository {
  async sendDirectPush(input: PushDispatchInput): Promise<PushDispatchResult> {
    const result = await sendPushNotification(input.userId, {
      title: input.title,
      body: input.body,
      url: input.url || "/",
      icon: "/icons/manifest-icon-192.maskable.png",
      data: input.data ?? undefined,
    })

    return {
      success: result.success,
      sent: result.sent,
      failed: result.failed,
      reason: result.reason,
      notificationId: `push_${input.userId}_${Date.now()}`,
    }
  }
}

export class PrismaSendTestNotificationRepository implements SendTestNotificationRepository {
  async sendTestNotification(userId: string): Promise<TestNotificationResult> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      throw new Error("Usuario no encontrado")
    }

    const subscriptions = await prisma.pushSubscription.findMany({
      where: { userId: user.id },
    })

    const notificationPayload = {
      title: "🔔 Notificacion de prueba",
      body: `Hola ${user.firstName}! Esta es una notificacion de prueba desde el sistema.`,
      url: "/installations",
      icon: "/icons/manifest-icon-192.maskable.png",
      tag: "test-notification",
      data: {
        type: "test",
        timestamp: new Date().toISOString(),
      },
    }

    const pushResult = await sendPushNotification(user.id, notificationPayload)

    const notification = await prisma.notification.create({
      data: {
        userId: user.id,
        title: notificationPayload.title,
        body: notificationPayload.body,
        type: "system",
        link: notificationPayload.url,
        data: notificationPayload.data,
      },
    })

    try {
      await pusherServer.trigger(getUserChannel(user.id), "new-notification", {
        id: notification.id,
        userId: user.id,
        title: notificationPayload.title,
        body: notificationPayload.body,
        type: "system",
        link: notificationPayload.url,
        data: notificationPayload.data,
        read: false,
        createdAt: notification.createdAt.toISOString(),
      })
    } catch {
      // Keep behavior non-blocking: DB notification remains authoritative.
    }

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: `${user.firstName} ${user.lastName}`,
      },
      subscriptions: subscriptions.length,
      pushResult: {
        success: pushResult.success,
        sent: pushResult.sent,
        failed: pushResult.failed,
        reason: pushResult.reason,
      },
      notificationId: notification.id,
    }
  }
}
