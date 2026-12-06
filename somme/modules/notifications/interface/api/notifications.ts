import type {
  NotificationResponse,
  NotificationListResponse,
  NotificationListParams,
  NotificationInput,
} from "../../application/ports/notification-repository"
import {
  ListNotificationsUseCase,
  GetNotificationUseCase,
  CreateNotificationUseCase,
  MarkReadNotificationUseCase,
  MarkAllAsReadNotificationUseCase,
  DeleteNotificationUseCase,
  RegisterPushSubscriptionUseCase,
  SendDirectPushUseCase,
  SendTestNotificationUseCase,
} from "../../application/use-cases/notification-use-cases"
import {
  PrismaListNotificationRepository,
  PrismaGetNotificationRepository,
  PrismaCreateNotificationRepository,
  PrismaMarkReadRepository,
  PrismaMarkAllAsReadRepository,
  PrismaDeleteNotificationRepository,
  PrismaRegisterPushSubscriptionRepository,
  PrismaSendDirectPushRepository,
  PrismaSendTestNotificationRepository,
} from "../../infrastructure/prisma/prisma-notification-repository"
import { parsePushDispatchInput, parsePushSubscriptionInput } from "../../domain/notification"

// Use cases with Prisma repositories
const listUseCase = new ListNotificationsUseCase(new PrismaListNotificationRepository())
const getUseCase = new GetNotificationUseCase(new PrismaGetNotificationRepository())
const createUseCase = new CreateNotificationUseCase(new PrismaCreateNotificationRepository())
const markReadUseCase = new MarkReadNotificationUseCase(new PrismaMarkReadRepository())
const markAllAsReadUseCase = new MarkAllAsReadNotificationUseCase(new PrismaMarkAllAsReadRepository())
const deleteUseCase = new DeleteNotificationUseCase(new PrismaDeleteNotificationRepository())
const registerPushSubscriptionUseCase = new RegisterPushSubscriptionUseCase(
  new PrismaRegisterPushSubscriptionRepository(),
)
const sendDirectPushUseCase = new SendDirectPushUseCase(new PrismaSendDirectPushRepository())
const sendTestNotificationUseCase = new SendTestNotificationUseCase(
  new PrismaSendTestNotificationRepository(),
)

// Public API functions for route handlers

/**

* List notifications for a user
 */
export async function listNotificationsWithPrisma(
  params: NotificationListParams
): Promise<NotificationListResponse> {
  return listUseCase.execute(params)
}

/**
 * Get a notification by ID
 */
export async function getNotificationWithPrisma(id: string): Promise<NotificationResponse | null> {
  return getUseCase.execute(id)
}

/**
 * Create a new notification (includes push notification side effect)
 */
export async function createNotificationWithPrisma(input: unknown): Promise<NotificationResponse> {
  return createUseCase.execute(input)
}

/**
 * Mark a notification as read
 */
export async function markReadNotificationWithPrisma(id: string, userId: string): Promise<void> {
  return markReadUseCase.execute(id, userId)
}

/**
 * Delete a notification
 */
export async function deleteNotificationWithPrisma(id: string, userId: string): Promise<void> {
  return deleteUseCase.execute(id, userId)
}

export async function registerPushSubscriptionWithPrisma(input: unknown, userId: string) {
  const parsed = parsePushSubscriptionInput(input, userId)
  return registerPushSubscriptionUseCase.execute(parsed)
}

export async function sendDirectPushWithPrisma(input: unknown) {
  const parsed = parsePushDispatchInput(input)
  return sendDirectPushUseCase.execute(parsed)
}

export async function markAllNotificationsAsReadWithPrisma(userId: string): Promise<void> {
  return markAllAsReadUseCase.execute(userId)
}

export async function sendTestNotificationWithPrisma(userId: string) {
  return sendTestNotificationUseCase.execute(userId)
}
