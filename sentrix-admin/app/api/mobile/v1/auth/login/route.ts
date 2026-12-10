import { type NextRequest, NextResponse } from "next/server"
import { getClientIP } from "@/lib/session-utils"
import { logger } from "@/lib/server/logger"
import {
  clearMobileLoginFailures,
  getMobileLoginRetryAfter,
  recordMobileLoginFailure,
} from "@/lib/server/mobile-login-rate-limit"
import { loginWithPrisma } from "@/modules/auth/interface/api/auth"
import {
  InvalidCredentialsError,
  UserForbiddenError,
  UserInactiveError,
  UserNoRoleError,
} from "@/modules/auth/domain/auth"

function isAuthenticationFailure(error: unknown): boolean {
  if (
    error instanceof InvalidCredentialsError ||
    error instanceof UserInactiveError ||
    error instanceof UserNoRoleError ||
    error instanceof UserForbiddenError
  ) {
    return true
  }

  const candidate = error as { name?: string; code?: string } | null
  return Boolean(
    candidate &&
      ([
        "InvalidCredentialsError",
        "UserInactiveError",
        "UserNoRoleError",
        "UserForbiddenError",
      ].includes(candidate.name || "") ||
        candidate.code === "INVALID_CREDENTIALS"),
  )
}

function rateLimitResponse(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: "Demasiados intentos. Intenta nuevamente mas tarde." },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  )
}

export async function POST(request: NextRequest) {
  let email = ""
  const ipAddress = getClientIP(request)

  try {
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud invalida" }, { status: 400 })
    }

    const credentials = body as { email?: unknown; password?: unknown } | null
    if (
      !credentials ||
      typeof credentials.email !== "string" ||
      typeof credentials.password !== "string" ||
      !credentials.email.trim() ||
      !credentials.password ||
      credentials.email.length > 254 ||
      credentials.password.length > 1024
    ) {
      return NextResponse.json({ error: "Email y contrasena son obligatorios" }, { status: 400 })
    }

    email = credentials.email.trim().toLowerCase()
    const retryAfterSeconds = await getMobileLoginRetryAfter(ipAddress, email)
    if (retryAfterSeconds !== null) {
      return rateLimitResponse(retryAfterSeconds)
    }

    const result = await loginWithPrisma({
      email,
      password: credentials.password,
      userAgent: request.headers.get("user-agent") || "SENTRIX Mobile",
      ipAddress,
    })

    try {
      await clearMobileLoginFailures(ipAddress, email)
    } catch (rateLimitError) {
      logger.error("Mobile login rate limit reset error:", rateLimitError)
    }
    logger.info("security.auth.mobile_login_success", { ipAddress })

    return NextResponse.json({
      token: result.sessionId,
      expiresAt: result.expiresAt,
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        role: result.user.role,
        branchId: result.user.branchId,
      },
    })
  } catch (error) {
    if (email && isAuthenticationFailure(error)) {
      try {
        await recordMobileLoginFailure(ipAddress, email)
      } catch (rateLimitError) {
        logger.error("Mobile login rate limit record error:", rateLimitError)
        return NextResponse.json({ error: "Servicio temporalmente no disponible" }, { status: 503 })
      }
      logger.warn?.("security.auth.mobile_login_failed", { ipAddress })
      return NextResponse.json({ error: "Credenciales invalidas" }, { status: 401 })
    }

    logger.error("Mobile login error:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}