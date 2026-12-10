import type {
  NotificationInput,
  NotificationListParams,
  PushDispatchInput,
  PushDispatchResult,
  PushSubscriptionInput,
  PushSubscriptionResult,
  TestNotificationResult,
} from "../../domain/notification"

export type { NotificationInput, NotificationListParams }

export interface NotificationResponse {
  id: string
  userId: string
  title: string
  body: string
  type: string
  link: string | null
  data: Record<string, unknown> | null
  read: boolean
  createdAt: string
}

export interface NotificationListResponse {
  notifications: NotificationResponse[]
  total: number
  unreadCount: number
}

export interface ListNotificationRepository {
  list(params: NotificationListParams): Promise<NotificationListResponse>
}

export interface GetNotificationRepository {
  getById(id: string): Promise<NotificationResponse | null>
}

export interface CreateNotificationRepository {
  create(input: NotificationInput): Promise<NotificationResponse>
}

export interface MarkReadRepository {
  markAsRead(id: string, userId: string): Promise<void>
}

export interface MarkAllAsReadRepository {
  markAllAsRead(userId: string): Promise<void>
}

export interface DeleteNotificationRepository {
  delete(id: string, userId: string): Promise<void>
}

export interface RegisterPushSubscriptionRepository {
  registerPushSubscription(input: PushSubscriptionInput): Promise<PushSubscriptionResult>
}

export interface SendDirectPushRepository {
  sendDirectPush(input: PushDispatchInput): Promise<PushDispatchResult>
}

export interface SendTestNotificationRepository {
  sendTestNotification(userId: string): Promise<TestNotificationResult>
}
