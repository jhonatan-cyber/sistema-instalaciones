// Prisma Auth Repository

import { prisma } from "@/lib/prisma"
import { pusherServer } from "@/lib/pusher"
import type { AuthRepository } from "../../application/ports/auth-repository"
import type {
  ActiveSession,
  AuthSession,
  AuthUser,
  PusherAuthResult,
  PusherSessionUser,
} from "../../domain/auth"
import { SessionNotFoundError } from "../../domain/auth"

export class PrismaAuthRepository implements AuthRepository {
  async getUserByEmail(email: string): Promise<AuthUser | null> {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    })
    if (!user) return null
    return this.mapUser(user)
  }

  async getUserById(id: string): Promise<AuthUser | null> {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        role: {
          select: {
            name: true,
            permissions: true,
          },
        },
      },
    })
    if (!user) return null
    return this.mapUserWithPermissions(user)
  }

  async createSession(data: {
    userId: string
    sessionId: string
    deviceInfo: string
    ipAddress: string
    userAgent: string
    expiresAt: Date
  }): Promise<AuthSession> {
    const session = await prisma.userSession.create({
      data: {
        userId: data.userId,
        sessionId: data.sessionId,
        deviceInfo: data.deviceInfo,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        expiresAt: data.expiresAt,
      },
    })
    return session as AuthSession
  }

  async createActivityLog(data: {
    userId: string
    action: string
    description: string
    metadata: string
    ipAddress: string
    userAgent: string
  }): Promise<void> {
    await prisma.activityLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        description: data.description,
        metadata: data.metadata,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    })
  }

  async cleanupExpiredSessions(userId: string): Promise<number> {
    const result = await prisma.userSession.updateMany({
      where: {
        userId,
        expiresAt: { lt: new Date() },
        isActive: true,
      },
      data: {
        isActive: false,
      },
    })
    return result.count
  }

  async deleteAllUserSessions(userId: string): Promise<number> {
    const result = await prisma.userSession.deleteMany({
      where: { userId },
    })
    return result.count
  }

  async listActiveSessions(userId: string): Promise<ActiveSession[]> {
    const sessions = await prisma.userSession.findMany({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastSeenAt: "desc" },
      select: {
        id: true,
        sessionId: true,
        deviceInfo: true,
        ipAddress: true,
        lastSeenAt: true,
        createdAt: true,
        expiresAt: true,
      },
    })

    return sessions.map((session) => ({
      id: session.id,
      sessionId: session.sessionId,
      deviceInfo: session.deviceInfo,
      ipAddress: session.ipAddress,
      lastSeenAt: session.lastSeenAt,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
    }))
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await prisma.userSession.findFirst({
      where: {
        sessionId,
        userId,
        isActive: true,
      },
      select: {
        id: true,
        deviceInfo: true,
      },
    })

    if (!session) {
      throw new SessionNotFoundError()
    }

    await prisma.userSession.update({
      where: { id: session.id },
      data: { isActive: false },
    })

    await prisma.activityLog.create({
      data: {
        userId,
        action: "SESSION_REVOKED",
        description: "Sesión revocada por el usuario",
        metadata: JSON.stringify({
          revokedSessionId: session.id,
          revokedSessionDevice:
            this.parseDeviceInfo(session.deviceInfo)?.device || "Dispositivo desconocido",
        }),
      },
    })
  }

  async revokeOtherSessions(userId: string, currentSessionId: string): Promise<number> {
    const result = await prisma.userSession.updateMany({
      where: {
        userId,
        isActive: true,
        sessionId: { not: currentSessionId },
      },
      data: {
        isActive: false,
      },
    })

    await prisma.activityLog.create({
      data: {
        userId,
        action: "BULK_SESSION_REVOKE",
        description: "Se cerraron todas las demás sesiones",
        metadata: JSON.stringify({
          revokedCount: result.count,
          currentSessionId,
        }),
      },
    })

    return result.count
  }

  async logoutCurrentSession(userId: string, sessionId: string): Promise<void> {
    await prisma.userSession.updateMany({
      where: {
        sessionId,
        userId,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    })
  }

  async getValidSessionUser(sessionId: string): Promise<PusherSessionUser | null> {
    const session = await prisma.userSession.findFirst({
      where: {
        sessionId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    })

    if (!session?.user) {
      return null
    }

    return {
      id: session.user.id,
      email: session.user.email,
    }
  }

  async authorizeChannel(
    socketId: string,
    channelName: string,
  ): Promise<PusherAuthResult> {
    return pusherServer.authorizeChannel(socketId, channelName)
  }

  private mapUser(user: {
    id: string
    email: string
    ci: string
    firstName: string
    lastName: string
    password: string
    roleId: string | null
    role: { name: string } | null
    status: string
    address: string | null
    phone: string | null
    image: string | null
    branchId: string | null
  }): AuthUser {
    return {
      id: user.id,
      email: user.email,
      ci: user.ci,
      firstName: user.firstName,
      lastName: user.lastName,
      password: user.password,
      roleId: user.roleId,
      role: user.role ? { name: user.role.name } : null,
      status: user.status,
      address: user.address,
      phone: user.phone,
      image: user.image,
      branchId: user.branchId,
    }
  }

  private mapUserWithPermissions(user: {
    id: string
    email: string
    ci: string
    firstName: string
    lastName: string
    password: string
    roleId: string | null
    role: { name: string } | null
    status: string
    address: string | null
    phone: string | null
    image: string | null
    branchId: string | null
  }): AuthUser {
    return {
      id: user.id,
      email: user.email,
      ci: user.ci,
      firstName: user.firstName,
      lastName: user.lastName,
      password: user.password,
      roleId: user.roleId,
      role: user.role ? { name: user.role.name } : null,
      status: user.status,
      address: user.address,
      phone: user.phone,
      image: user.image,
      branchId: user.branchId,
    }
  }

  private parseDeviceInfo(deviceInfo: unknown): { device?: string } | null {
    if (!deviceInfo) return null
    if (typeof deviceInfo === "string") {
      try {
        return JSON.parse(deviceInfo) as { device?: string }
      } catch {
        return null
      }
    }
    if (typeof deviceInfo === "object") {
      return deviceInfo as { device?: string }
    }
    return null
  }
}
