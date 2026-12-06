import { logger } from "@/lib/server/logger";
// Auth Use Cases

import bcrypt from "bcryptjs"
import { generateSessionId, extractDeviceInfo, getSimulatedLocation } from "@/modules/auth/domain/services/SessionDomainService"
import type {
  AuthRepository,
  AuthorizePusherChannelUseCase,
  ForceRefreshUseCase,
  ListActiveSessionsUseCase,
  LoginUseCase,
  LogoutUseCase,
  RevokeOtherSessionsUseCase,
  RevokeSessionUseCase,
} from "../../application/ports/auth-repository"
import {
  CurrentSessionRevokeError,
  InvalidRealtimeChannelParamsError,
  InvalidSessionError,
  InvalidCredentialsError,
  UserInactiveError,
  UserNoRoleError,
  UserForbiddenError,
  AuthUserNotFoundError,
  SessionNotFoundError,
  UnauthorizedChannelError,
  type LoginResult,
  type ForceRefreshResult,
  type ActiveSessionListResult,
  type RevokeSessionResult,
} from "../../domain/auth"

export class LoginUseCaseImpl implements LoginUseCase {
  constructor(private readonly repository: AuthRepository) {}

  async execute(input: {
    email: string
    password: string
    userAgent?: string
    ipAddress: string
  }): Promise<LoginResult> {
    const { email, password, userAgent, ipAddress } = input

    if (!email || !password) {
      throw new InvalidCredentialsError()
    }

    // 1. Find user by email
    const user = await this.repository.getUserByEmail(email)
    if (!user) {
      throw new InvalidCredentialsError()
    }

    // 2. Check user status
    if (user.status !== "active") {
      throw new UserInactiveError()
    }

    // 3. Check role
    if (!user.role) {
      throw new UserNoRoleError()
    }
    if (user.role.name === "sin_acceso") {
      throw new UserForbiddenError()
    }

    // 4. Verify password
    const isValidPassword = await bcrypt.compare(password, user.password)
    if (!isValidPassword) {
      throw new InvalidCredentialsError()
    }

    // 5. Create session
    const sessionId = generateSessionId()
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    const deviceInfo = extractDeviceInfo(userAgent || "")
    const location = getSimulatedLocation(ipAddress)

    await this.repository.createSession({
      userId: user.id,
      sessionId,
      deviceInfo: JSON.stringify(deviceInfo),
      ipAddress,
      userAgent: userAgent || "",
      expiresAt,
    })

    try {
      await this.repository.createActivityLog({
        userId: user.id,
        action: "LOGIN",
        description: "Usuario inició sesión",
        metadata: JSON.stringify({
          device: deviceInfo.device,
          browser: `${deviceInfo.browser} ${deviceInfo.version}`,
          location,
        }),
        ipAddress,
        userAgent: userAgent || "",
      })

      // Cleanup expired sessions
      await this.repository.cleanupExpiredSessions(user.id)
    } catch (err) {
      // Non-critical tasks: no deben bloquear un login ya autenticado y con sesion persistida.
      logger.error("Login post-session side effects error:", err)
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        ci: user.ci,
        role: user.role?.name || null,
        roleId: user.roleId,
        address: user.address,
        phone: user.phone,
        image: user.image,
        status: user.status,
        branchId: user.branchId,
      },
      sessionId,
      expiresAt: expiresAt.toISOString(),
    }
  }
}

export class ForceRefreshUseCaseImpl implements ForceRefreshUseCase {
  constructor(private readonly repository: AuthRepository) {}

  async execute(input: {
    userId?: string
    email?: string
  }): Promise<ForceRefreshResult> {
    const { userId, email } = input

    if (!userId && !email) {
      throw new AuthUserNotFoundError()
    }

    // Find user
    let user
    if (userId) {
      user = await this.repository.getUserById(userId)
    } else if (email) {
      user = await this.repository.getUserByEmail(email)
    }

    if (!user) {
      throw new AuthUserNotFoundError()
    }

    // Delete all sessions
    const deletedCount = await this.repository.deleteAllUserSessions(user.id)

    const permissions = user.role?.name ? [user.role.name] : []
    
    return {
      user: {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role?.name || null,
      },
      sessionsDeleted: deletedCount,
      currentPermissions: {
        total: permissions.length,
        inventory: permissions.filter(p => p.startsWith("inventory:")),
        products: permissions.filter(p => p.startsWith("products:")),
      },
    }
  }
}

export class ListActiveSessionsUseCaseImpl implements ListActiveSessionsUseCase {
  constructor(private readonly repository: AuthRepository) {}

  async execute(input: { userId: string }): Promise<ActiveSessionListResult> {
    const sessions = await this.repository.listActiveSessions(input.userId)
    return {
      success: true,
      data: sessions,
    }
  }
}

export class RevokeSessionUseCaseImpl implements RevokeSessionUseCase {
  constructor(private readonly repository: AuthRepository) {}

  async execute(input: {
    userId: string
    sessionId: string
    currentSessionId?: string | null
  }): Promise<RevokeSessionResult> {
    if (!input.sessionId) {
      throw new SessionNotFoundError()
    }

    if (input.currentSessionId && input.sessionId === input.currentSessionId) {
      throw new CurrentSessionRevokeError()
    }

    await this.repository.revokeSession(input.userId, input.sessionId)

    return {
      success: true,
      message: "Sesión cerrada exitosamente",
    }
  }
}

export class RevokeOtherSessionsUseCaseImpl implements RevokeOtherSessionsUseCase {
  constructor(private readonly repository: AuthRepository) {}

  async execute(input: {
    userId: string
    currentSessionId: string
  }): Promise<RevokeSessionResult> {
    const count = await this.repository.revokeOtherSessions(
      input.userId,
      input.currentSessionId,
    )

    return {
      success: true,
      message: `Se cerraron ${count} sesión(es) exitosamente`,
    }
  }
}

export class LogoutUseCaseImpl implements LogoutUseCase {
  constructor(private readonly repository: AuthRepository) {}

  async execute(input: { userId: string; sessionId: string }): Promise<{ success: true }> {
    await this.repository.logoutCurrentSession(input.userId, input.sessionId)
    return { success: true }
  }
}

export class AuthorizePusherChannelUseCaseImpl implements AuthorizePusherChannelUseCase {
  constructor(private readonly repository: AuthRepository) {}

  async execute(input: {
    sessionId: string
    socketId: string
    channelName: string
  }) {
    if (!input.sessionId || !input.socketId || !input.channelName) {
      throw new InvalidRealtimeChannelParamsError()
    }

    const sessionUser = await this.repository.getValidSessionUser(input.sessionId)
    if (!sessionUser) {
      throw new InvalidSessionError()
    }

    const allowedChannels = new Set([
      `private-user-${sessionUser.id}`,
      `user-${sessionUser.id}`,
    ])

    if (!allowedChannels.has(input.channelName)) {
      throw new UnauthorizedChannelError()
    }

    return this.repository.authorizeChannel(input.socketId, input.channelName)
  }
}
