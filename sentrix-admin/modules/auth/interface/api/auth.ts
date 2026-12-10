import {
  AuthorizePusherChannelUseCaseImpl,
  ForceRefreshUseCaseImpl,
  ListActiveSessionsUseCaseImpl,
  LoginUseCaseImpl,
  LogoutUseCaseImpl,
  RevokeOtherSessionsUseCaseImpl,
  RevokeSessionUseCaseImpl,
} from "../../application/use-cases/auth-use-cases"
import { PrismaAuthRepository } from "../../infrastructure/prisma/prisma-auth-repository"
import { presentActiveSession } from "../presenters/session-presenter"

const authRepository = new PrismaAuthRepository()

const loginUseCase = new LoginUseCaseImpl(authRepository)
const forceRefreshUseCase = new ForceRefreshUseCaseImpl(authRepository)
const listActiveSessionsUseCase = new ListActiveSessionsUseCaseImpl(authRepository)
const revokeSessionUseCase = new RevokeSessionUseCaseImpl(authRepository)
const revokeOtherSessionsUseCase = new RevokeOtherSessionsUseCaseImpl(authRepository)
const logoutUseCase = new LogoutUseCaseImpl(authRepository)
const authorizePusherChannelUseCase = new AuthorizePusherChannelUseCaseImpl(authRepository)

export async function loginWithPrisma(input: {
  email: string
  password: string
  userAgent?: string
  ipAddress: string
}) {
  return loginUseCase.execute(input)
}

export async function forceRefreshWithPrisma(input: {
  userId?: string
  email?: string
}) {
  return forceRefreshUseCase.execute(input)
}

export async function listActiveSessionsWithPrisma(input: {
  userId: string
  currentSessionId?: string | null
}) {
  const result = await listActiveSessionsUseCase.execute({ userId: input.userId })

  return {
    success: true as const,
    data: result.data.map((session) =>
      presentActiveSession(session, input.currentSessionId),
    ),
  }
}

export async function revokeSessionWithPrisma(input: {
  userId: string
  sessionId: string
  currentSessionId?: string | null
}) {
  return revokeSessionUseCase.execute(input)
}

export async function revokeOtherSessionsWithPrisma(input: {
  userId: string
  currentSessionId: string
}) {
  return revokeOtherSessionsUseCase.execute(input)
}

export async function logoutWithPrisma(input: { userId: string; sessionId: string }) {
  return logoutUseCase.execute(input)
}

export async function authorizePusherChannelWithPrisma(input: {
  sessionId: string
  socketId: string
  channelName: string
}) {
  return authorizePusherChannelUseCase.execute(input)
}
