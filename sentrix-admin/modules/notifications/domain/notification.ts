export type NotificationInput = {
  userId: string
  title: string
  body: string
  type: string
  link?: string | null
  data?: Record<string, unknown> | null
}

export type NotificationListParams = {
  userId: string
  limit: number
  offset: number
  unreadOnly?: boolean
}

export type PushSubscriptionInput = {
  userId: string
  endpoint: string
  p256dh: string
  auth: string
}

export type PushSubscriptionResult = {
  id: string
}

export type PushDispatchInput = {
  userId: string
  title: string
  body: string
  url?: string | null
  data?: Record<string, unknown> | null
}

export type PushDispatchResult = {
  success: boolean
  sent: number
  failed: number
  reason?: string
  notificationId: string
}

export type TestNotificationResult = {
  success: true
  user: {
    id: string
    email: string
    name: string
  }
  subscriptions: number
  pushResult: {
    success: boolean
    sent: number
    failed: number
    reason?: string
  }
  notificationId: string
}

export function assertValidNotificationInput(input: unknown): asserts input is NotificationInput {
  if (!input || typeof input !== "object") {
    throw new NotificationValidationError("INVALID_INPUT", "Datos invalidos")
  }
  const data = input as Record<string, unknown>
  if (!data.userId || typeof data.userId !== "string" || !data.userId.trim()) {
    throw new NotificationValidationError("INVALID_USER_ID", "El userId es requerido")
  }
  if (!data.title || typeof data.title !== "string" || !data.title.trim()) {
    throw new NotificationValidationError("INVALID_TITLE", "El titulo es requerido")
  }
  if (!data.body || typeof data.body !== "string" || !data.body.trim()) {
    throw new NotificationValidationError("INVALID_BODY", "El cuerpo es requerido")
  }
  if (!data.type || typeof data.type !== "string" || !data.type.trim()) {
    throw new NotificationValidationError("INVALID_TYPE", "El tipo es requerido")
  }
}

export function assertValidNotificationListParams(input: unknown): asserts input is NotificationListParams {
  if (!input || typeof input !== "object") {
    throw new NotificationValidationError("INVALID_INPUT", "Datos invalidos")
  }
  const data = input as Record<string, unknown>
  if (!data.userId || typeof data.userId !== "string") {
    throw new NotificationValidationError("INVALID_USER_ID", "El userId es requerido")
  }
  if (typeof data.limit !== "number" || data.limit < 0) {
    throw new NotificationValidationError("INVALID_LIMIT", "El limite debe ser un numero positivo")
  }
  if (typeof data.offset !== "number" || data.offset < 0) {
    throw new NotificationValidationError("INVALID_OFFSET", "El offset debe ser un numero positivo")
  }
}

export function parsePushSubscriptionInput(
  input: unknown,
  userId: string,
): PushSubscriptionInput {
  if (!input || typeof input !== "object") {
    throw new NotificationValidationError("INVALID_INPUT", "Datos invalidos")
  }

  const payload = input as Record<string, unknown>
  const subscription =
    payload.subscription && typeof payload.subscription === "object"
      ? (payload.subscription as Record<string, unknown>)
      : null

  if (!subscription) {
    throw new NotificationValidationError(
      "INVALID_SUBSCRIPTION",
      "subscription debe ser un objeto",
    )
  }

  const endpoint = subscription.endpoint
  if (!endpoint || typeof endpoint !== "string" || !endpoint.trim()) {
    throw new NotificationValidationError("INVALID_ENDPOINT", "endpoint es requerido")
  }

  try {
    new URL(endpoint)
  } catch {
    throw new NotificationValidationError("INVALID_ENDPOINT", "endpoint debe ser una URL valida")
  }

  const keys =
    subscription.keys && typeof subscription.keys === "object"
      ? (subscription.keys as Record<string, unknown>)
      : null

  if (!keys) {
    throw new NotificationValidationError("INVALID_KEYS", "keys debe ser un objeto")
  }

  const p256dh = keys.p256dh
  const auth = keys.auth

  if (!p256dh || typeof p256dh !== "string" || !p256dh.trim()) {
    throw new NotificationValidationError("INVALID_P256DH", "p256dh es requerido")
  }

  if (!auth || typeof auth !== "string" || !auth.trim()) {
    throw new NotificationValidationError("INVALID_AUTH", "auth es requerido")
  }

  return {
    userId,
    endpoint: endpoint.trim(),
    p256dh: p256dh.trim(),
    auth: auth.trim(),
  }
}

export function parsePushDispatchInput(input: unknown): PushDispatchInput {
  if (!input || typeof input !== "object") {
    throw new NotificationValidationError("INVALID_INPUT", "Datos invalidos")
  }

  const data = input as Record<string, unknown>
  if (!data.userId || typeof data.userId !== "string" || !data.userId.trim()) {
    throw new NotificationValidationError("INVALID_USER_ID", "userId es requerido")
  }
  if (!data.title || typeof data.title !== "string" || !data.title.trim()) {
    throw new NotificationValidationError("INVALID_TITLE", "title es requerido")
  }
  if (!data.body || typeof data.body !== "string" || !data.body.trim()) {
    throw new NotificationValidationError("INVALID_BODY", "body es requerido")
  }
  if (data.url !== undefined && data.url !== null && typeof data.url !== "string") {
    throw new NotificationValidationError("INVALID_URL", "url debe ser string")
  }
  if (data.data !== undefined && data.data !== null) {
    if (typeof data.data !== "object" || Array.isArray(data.data)) {
      throw new NotificationValidationError("INVALID_DATA", "data debe ser un objeto")
    }
    const dataSize = JSON.stringify(data.data).length / 1024
    if (dataSize > 4) {
      throw new NotificationValidationError("INVALID_DATA", "data no puede exceder 4KB")
    }
  }

  return {
    userId: data.userId.trim(),
    title: data.title.trim(),
    body: data.body.trim(),
    url: typeof data.url === "string" ? data.url.trim() || "/" : "/",
    data: (data.data as Record<string, unknown> | null | undefined) ?? undefined,
  }
}

export class NotificationValidationError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message)
    this.name = "NotificationValidationError"
  }
}

export class NotificationNotFoundError extends Error {
  constructor() {
    super("Notificacion no encontrada")
    this.name = "NotificationNotFoundError"
  }
}

export function isNotificationDomainError(error: unknown): error is NotificationValidationError {
  return error instanceof NotificationValidationError
}

export function isNotificationNotFoundError(error: unknown): error is NotificationNotFoundError {
  return error instanceof NotificationNotFoundError
}
