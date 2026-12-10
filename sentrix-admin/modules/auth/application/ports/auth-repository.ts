

import type {
  ActiveSession,
  AuthUser,
  AuthSession,
  ForceRefreshResult,
  LoginResult,
  PusherAuthResult,
  PusherSessionUser,
} from "../../domain/auth"

export interface AuthRepository {

  getUserByEmail(email: string): Promise<AuthUser | null>
  getUserById(id: string): Promise<AuthUser | null>


  createSession(data: {
    userId: string
    sessionId: string
    deviceInfo: string
    ipAddress: string
    userAgent: string
    expiresAt: Date
  }): Promise<AuthSession>


  createActivityLog(data: {
    userId: string
    action: string
    description: string
    metadata: string
    ipAddress: string
    userAgent: string
  }): Promise<void>


  cleanupExpiredSessions(userId: string): Promise<number>


  deleteAllUserSessions(userId: string): Promise<number>


  listActiveSessions(userId: string): Promise<ActiveSession[]>
  revokeSession(userId: string, sessionId: string): Promise<void>
  revokeOtherSessions(userId: string, currentSessionId: string): Promise<number>
  logoutCurrentSession(userId: string, sessionId: string): Promise<void>


  getValidSessionUser(sessionId: string): Promise<PusherSessionUser | null>
  authorizeChannel(socketId: string, channelName: string): Promise<PusherAuthResult>
}

export interface LoginUseCase {
  execute(input: {
    email: string
    password: string
    userAgent?: string
    ipAddress: string
  }): Promise<LoginResult>
}

export interface ForceRefreshUseCase {
  execute(input: {
    userId?: string
    email?: string
  }): Promise<ForceRefreshResult>
}

export interface ListActiveSessionsUseCase {
  execute(input: { userId: string }): Promise<{ success: true; data: ActiveSession[] }>
}

export interface RevokeSessionUseCase {
  execute(input: {
    userId: string
    sessionId: string
    currentSessionId?: string | null
  }): Promise<{ success: true; message: string }>
}

export interface RevokeOtherSessionsUseCase {
  execute(input: {
    userId: string
    currentSessionId: string
  }): Promise<{ success: true; message: string }>
}

export interface LogoutUseCase {
  execute(input: {
    userId: string
    sessionId: string
  }): Promise<{ success: true }>
}

export interface AuthorizePusherChannelUseCase {
  execute(input: {
    sessionId: string
    socketId: string
    channelName: string
  }): Promise<PusherAuthResult>
}
