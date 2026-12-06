import {
  assertValidNotificationInput,
  isNotificationDomainError,
  isNotificationNotFoundError,
  NotificationValidationError,
  NotificationNotFoundError,
  NotificationInput,
  NotificationListParams,
  PushDispatchResult,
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
} from "../ports/notification-repository"

export class ListNotificationsUseCase {
  constructor(private readonly repository: ListNotificationRepository) {}
  async execute(params: NotificationListParams): Promise<NotificationListResponse> {
    return this.repository.list(params)
  }
}

export class GetNotificationUseCase {
  constructor(private readonly repository: GetNotificationRepository) {}
  async execute(id: string): Promise<NotificationResponse> {
    const notification = await this.repository.getById(id)
    if (!notification) throw new NotificationNotFoundError()
    return notification
  }
}

export class CreateNotificationUseCase {
  constructor(private readonly repository: CreateNotificationRepository) {}
  async execute(input: unknown): Promise<NotificationResponse> {
    try {
      assertValidNotificationInput(input)
    } catch (error) {
      if (isNotificationDomainError(error)) throw error
      throw new NotificationValidationError("INVALID_INPUT", "Datos inválidos")
    }
    return this.repository.create(input as NotificationInput)
  }
}

export class MarkReadNotificationUseCase {
  constructor(private readonly repository: MarkReadRepository) {}
  async execute(id: string, userId: string): Promise<void> {
    if (!id) throw new NotificationValidationError("INVALID_ID", "ID requerido")
    if (!userId) throw new NotificationValidationError("INVALID_USER_ID", "userId requerido")
    return this.repository.markAsRead(id, userId)
  }
}

export class MarkAllAsReadNotificationUseCase {
  constructor(private readonly repository: MarkAllAsReadRepository) {}
  async execute(userId: string): Promise<void> {
    if (!userId) throw new NotificationValidationError("INVALID_USER_ID", "userId requerido")
    return this.repository.markAllAsRead(userId)
  }
}

export class DeleteNotificationUseCase {
  constructor(private readonly repository: DeleteNotificationRepository) {}
  async execute(id: string, userId: string): Promise<void> {
    if (!id) throw new NotificationValidationError("INVALID_ID", "ID requerido")
    if (!userId) throw new NotificationValidationError("INVALID_USER_ID", "userId requerido")
    return this.repository.delete(id, userId)
  }
}

export class RegisterPushSubscriptionUseCase {
  constructor(private readonly repository: RegisterPushSubscriptionRepository) {}

  async execute(input: {
    userId: string
    endpoint: string
    p256dh: string
    auth: string
  }): Promise<PushSubscriptionResult> {
    if (!input.userId) {
      throw new NotificationValidationError("INVALID_USER_ID", "El userId es requerido")
    }
    if (!input.endpoint || !input.p256dh || !input.auth) {
      throw new NotificationValidationError(
        "INVALID_SUBSCRIPTION",
        "La suscripcion push es invalida",
      )
    }

    return this.repository.registerPushSubscription(input)
  }
}

export class SendDirectPushUseCase {
  constructor(private readonly repository: SendDirectPushRepository) {}

  async execute(input: {
    userId: string
    title: string
    body: string
    url?: string | null
    data?: Record<string, unknown> | null
  }): Promise<PushDispatchResult> {
    if (!input.userId || !input.title || !input.body) {
      throw new NotificationValidationError(
        "INVALID_PUSH_PAYLOAD",
        "userId, title y body son requeridos",
      )
    }
    return this.repository.sendDirectPush(input)
  }
}

export class SendTestNotificationUseCase {
  constructor(private readonly repository: SendTestNotificationRepository) {}

  async execute(userId: string): Promise<TestNotificationResult> {
    if (!userId) {
      throw new NotificationValidationError("INVALID_USER_ID", "El userId es requerido")
    }
    return this.repository.sendTestNotification(userId)
  }
}
