// Auth Domain - Errors and Types

export class AuthError extends Error {
  constructor(public code: string, public message: string) {
    super(message)
    this.name = "AuthError"
  }
}

export class InvalidCredentialsError extends AuthError {
  constructor() {
    super("INVALID_CREDENTIALS", "Credenciales inválidas")
    this.name = "InvalidCredentialsError"
  }
}

export class UserInactiveError extends AuthError {
  constructor() {
    super("USER_INACTIVE", "Usuario inactivo")
    this.name = "UserInactiveError"
  }
}

export class UserNoRoleError extends AuthError {
  constructor() {
    super("NO_ROLE", "Tu cuenta no tiene acceso al sistema. Contacta al administrador.")
    this.name = "UserNoRoleError"
  }
}

export class UserForbiddenError extends AuthError {
  constructor() {
    super("FORBIDDEN", "Tu cuenta no tiene acceso al sistema. Contacta al administrador.")
    this.name = "UserForbiddenError"
  }
}

export class AuthUserNotFoundError extends AuthError {
  constructor() {
    super("USER_NOT_FOUND", "Usuario no encontrado")
    this.name = "AuthUserNotFoundError"
  }
}

export class SessionNotFoundError extends AuthError {
  constructor() {
    super("SESSION_NOT_FOUND", "Sesión no encontrada")
    this.name = "SessionNotFoundError"
  }
}

export class CurrentSessionRevokeError extends AuthError {
  constructor() {
    super("CURRENT_SESSION_REVOKE", "No puedes cerrar tu sesión actual desde aquí")
    this.name = "CurrentSessionRevokeError"
  }
}

export class InvalidRealtimeChannelParamsError extends AuthError {
  constructor() {
    super("INVALID_REALTIME_PARAMS", "Parametros de tiempo real invalidos")
    this.name = "InvalidRealtimeChannelParamsError"
  }
}

export class InvalidSessionError extends AuthError {
  constructor() {
    super("INVALID_SESSION", "La sesion no es valida o ha expirado")
    this.name = "InvalidSessionError"
  }
}

export class UnauthorizedChannelError extends AuthError {
  constructor() {
    super("UNAUTHORIZED_CHANNEL", "No tienes permiso para acceder a este canal")
    this.name = "UnauthorizedChannelError"
  }
}

export interface AuthUser {
  id: string
  email: string
  ci: string
  firstName: string
  lastName: string
  password: string
  roleId: string | null
  role: {
    name: string
  } | null
  status: string
  address: string | null
  phone: string | null
  image: string | null
  branchId: string | null
}

export interface AuthSession {
  id: string
  userId: string
  sessionId: string
  deviceInfo: string
  ipAddress: string
  userAgent: string
  expiresAt: Date
  isActive: boolean
}

export interface ActiveSession {
  id: string
  sessionId: string
  deviceInfo: unknown
  ipAddress: string | null
  lastSeenAt: Date
  createdAt: Date
  expiresAt: Date
}

export interface LoginResult {
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
    ci: string
    role: string | null
    roleId: string | null
    address: string | null
    phone: string | null
    image: string | null
    status: string
    branchId: string | null
  }
  sessionId: string
  expiresAt: string
}

export interface ForceRefreshResult {
  user: {
    id: string
    name: string
    email: string
    role: string | null
  }
  sessionsDeleted: number
  currentPermissions: {
    total: number
    inventory: string[]
    products: string[]
  }
}

export interface ActiveSessionListResult {
  success: true
  data: ActiveSession[]
}

export interface RevokeSessionResult {
  success: true
  message: string
}

export interface PusherSessionUser {
  id: string
  email: string
}

export interface PusherAuthResult {
  auth: string
  channel_data?: string
}
