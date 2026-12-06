import { logger } from "@/lib/server/logger";
import { type NextRequest, NextResponse } from "next/server"
import { getClientIP } from "@/lib/session-utils"
import { loginWithPrisma } from "@/modules/auth/interface/api/auth"
import { InvalidCredentialsError, UserInactiveError, UserNoRoleError, UserForbiddenError } from "@/modules/auth/domain/auth"
import { prisma } from "@/lib/prisma"

const LOGIN_WINDOW_MS = 15 * 60 * 1000
const LOGIN_BLOCK_MS = 15 * 60 * 1000
const MAX_ATTEMPTS_PER_IP = 25
const MAX_ATTEMPTS_PER_IP_AND_EMAIL = 5

type AttemptBucket = {
  count: number
  firstAttemptAt: number
  blockedUntil: number
}

const loginAttempts = new Map<string, AttemptBucket>()
const RATE_LIMIT_KEYS = {
  ip: (ip: string) => `ip:${ip}`,
  identity: (ip: string, email: string) => `identity:${ip}:${email}`,
}

function getBucketState(key: string, now: number): AttemptBucket {
  const current = loginAttempts.get(key)
  if (!current) {
    const fresh = { count: 0, firstAttemptAt: now, blockedUntil: 0 }
    loginAttempts.set(key, fresh)
    return fresh
  }

  if (current.blockedUntil > 0 && current.blockedUntil <= now) {
    const fresh = { count: 0, firstAttemptAt: now, blockedUntil: 0 }
    loginAttempts.set(key, fresh)
    return fresh
  }

  if (now - current.firstAttemptAt > LOGIN_WINDOW_MS) {
    const fresh = { count: 0, firstAttemptAt: now, blockedUntil: 0 }
    loginAttempts.set(key, fresh)
    return fresh
  }

  return current
}

function isRateLimited(key: string, now: number): number | null {
  const bucket = getBucketState(key, now)
  if (bucket.blockedUntil > now) {
    return Math.ceil((bucket.blockedUntil - now) / 1000)
  }
  return null
}

function registerFailure(key: string, limit: number, now: number): void {
  const bucket = getBucketState(key, now)
  bucket.count += 1

  if (bucket.count >= limit) {
    bucket.blockedUntil = now + LOGIN_BLOCK_MS
  }

  loginAttempts.set(key, bucket)
}

function resetBucket(key: string): void {
  loginAttempts.delete(key)
}

function buildRateLimitResponse(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: "Demasiados intentos. Intenta nuevamente mas tarde." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    },
  )
}

function buildInvalidLoginResponse() {
  return NextResponse.json(
    { error: "Credenciales invalidas" },
    { status: 401 },
  )
}

async function getRateLimitRecord(key: string) {
  return prisma.loginRateLimit.findUnique({ where: { key } })
}

async function upsertRateLimitRecord(
  key: string,
  data: { count: number; firstAttemptAt: Date; blockedUntil: Date | null },
) {
  await prisma.loginRateLimit.upsert({
    where: { key },
    update: data,
    create: { key, ...data },
  })
}

async function deleteRateLimitRecord(key: string) {
  await prisma.loginRateLimit.deleteMany({ where: { key } })
}

async function isRateLimitedDistributed(key: string, now: number): Promise<number | null> {
  try {
    const row = await getRateLimitRecord(key)
    if (!row) return null
    const blockedUntil = row.blockedUntil ? new Date(row.blockedUntil).getTime() : 0
    if (blockedUntil > now) {
      return Math.ceil((blockedUntil - now) / 1000)
    }
    return null
  } catch {
    return null
  }
}

async function registerFailureDistributed(key: string, limit: number, now: number): Promise<void> {
  try {
    const row = await getRateLimitRecord(key)
    const nowDate = new Date(now)

    if (!row) {
      await upsertRateLimitRecord(key, {
        count: 1,
        firstAttemptAt: nowDate,
        blockedUntil: null,
      })
      return
    }

    const firstAttemptAt = new Date(row.firstAttemptAt).getTime()
    const resetWindow = now - firstAttemptAt > LOGIN_WINDOW_MS
    const baseCount = resetWindow ? 0 : Number(row.count || 0)
    const nextCount = baseCount + 1
    const blockedUntil = nextCount >= limit ? new Date(now + LOGIN_BLOCK_MS) : null

    await upsertRateLimitRecord(key, {
      count: nextCount,
      firstAttemptAt: resetWindow ? nowDate : new Date(row.firstAttemptAt),
      blockedUntil,
    })
  } catch {
    // Best effort only; in-memory limiter still active
  }
}

async function resetBucketDistributed(key: string): Promise<void> {
  try {
    await deleteRateLimitRecord(key)
  } catch {
    // Best effort only
  }
}

function isAuthenticationFailure(error: unknown): boolean {
  if (
    error instanceof InvalidCredentialsError ||
    error instanceof UserInactiveError ||
    error instanceof UserNoRoleError ||
    error instanceof UserForbiddenError
  ) {
    return true
  }

  const err = error as { name?: string; code?: string } | null
  const knownNames = new Set([
    "InvalidCredentialsError",
    "UserInactiveError",
    "UserNoRoleError",
    "UserForbiddenError",
  ])

  return Boolean(err && (knownNames.has(err.name || "") || err.code === "INVALID_CREDENTIALS"))
}

export async function POST(request: NextRequest) {
  let normalizedEmail = ""
  let ipAddress = "127.0.0.1"

  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    ipAddress = getClientIP(request)
    normalizedEmail = String(email).trim().toLowerCase()
    const now = Date.now()
    const ipKey = RATE_LIMIT_KEYS.ip(ipAddress)
    const identityKey = RATE_LIMIT_KEYS.identity(ipAddress, normalizedEmail)

    const ipRetryAfter = isRateLimited(ipKey, now)
    if (ipRetryAfter !== null) {
      return buildRateLimitResponse(ipRetryAfter)
    }
    const ipRetryAfterDistributed = await isRateLimitedDistributed(ipKey, now)
    if (ipRetryAfterDistributed !== null) {
      return buildRateLimitResponse(ipRetryAfterDistributed)
    }

    const identityRetryAfter = isRateLimited(identityKey, now)
    if (identityRetryAfter !== null) {
      return buildRateLimitResponse(identityRetryAfter)
    }
    const identityRetryAfterDistributed = await isRateLimitedDistributed(identityKey, now)
    if (identityRetryAfterDistributed !== null) {
      return buildRateLimitResponse(identityRetryAfterDistributed)
    }

    const userAgent = request.headers.get('user-agent') || ''

    const result = await loginWithPrisma({
      email: normalizedEmail,
      password,
      userAgent,
      ipAddress,
    })

    resetBucket(ipKey)
    resetBucket(identityKey)
    await resetBucketDistributed(ipKey)
    await resetBucketDistributed(identityKey)

    logger.info("security.auth.login_success", {
      email: normalizedEmail,
      ipAddress,
    })

    const response = NextResponse.json({
      ...result.user,
      expiresAt: result.expiresAt,
    })

    response.cookies.set('sessionId', result.sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: new Date(result.expiresAt),
      path: '/',
    })

    return response
  } catch (error) {
    const now = Date.now()
    const ipKey = RATE_LIMIT_KEYS.ip(ipAddress)
    const identityKey = RATE_LIMIT_KEYS.identity(ipAddress, normalizedEmail)

    if (isAuthenticationFailure(error)) {
      registerFailure(ipKey, MAX_ATTEMPTS_PER_IP, now)
      registerFailure(identityKey, MAX_ATTEMPTS_PER_IP_AND_EMAIL, now)
      await registerFailureDistributed(ipKey, MAX_ATTEMPTS_PER_IP, now)
      await registerFailureDistributed(identityKey, MAX_ATTEMPTS_PER_IP_AND_EMAIL, now)
      logger.warn?.("security.auth.login_failed", {
        email: normalizedEmail,
        ipAddress,
      })
      return buildInvalidLoginResponse()
    }

    logger.error("Login error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
