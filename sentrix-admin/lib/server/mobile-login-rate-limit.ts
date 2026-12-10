import { prisma } from "@/lib/prisma"

const LOGIN_WINDOW_MS = 15 * 60 * 1000
const LOGIN_BLOCK_MS = 15 * 60 * 1000
const MAX_ATTEMPTS_PER_IP = 25
const MAX_ATTEMPTS_PER_IP_AND_EMAIL = 5

function getKeys(ipAddress: string, email: string) {
  return [
    { key: `ip:${ipAddress}`, limit: MAX_ATTEMPTS_PER_IP },
    { key: `identity:${ipAddress}:${email}`, limit: MAX_ATTEMPTS_PER_IP_AND_EMAIL },
  ]
}

export async function getMobileLoginRetryAfter(
  ipAddress: string,
  email: string,
): Promise<number | null> {
  const now = Date.now()
  const rows = await Promise.all(
    getKeys(ipAddress, email).map(({ key }) =>
      prisma.loginRateLimit.findUnique({ where: { key } }),
    ),
  )

  for (const row of rows) {
    const blockedUntil = row?.blockedUntil?.getTime() ?? 0
    if (blockedUntil > now) {
      return Math.ceil((blockedUntil - now) / 1000)
    }
  }

  return null
}

export async function recordMobileLoginFailure(
  ipAddress: string,
  email: string,
): Promise<void> {
  const now = Date.now()

  await Promise.all(
    getKeys(ipAddress, email).map(async ({ key, limit }) => {
      const current = await prisma.loginRateLimit.findUnique({ where: { key } })
      const resetWindow = !current || now - current.firstAttemptAt.getTime() > LOGIN_WINDOW_MS
      const count = (resetWindow ? 0 : current.count) + 1
      const firstAttemptAt = resetWindow ? new Date(now) : current.firstAttemptAt
      const blockedUntil = count >= limit ? new Date(now + LOGIN_BLOCK_MS) : null

      await prisma.loginRateLimit.upsert({
        where: { key },
        update: { count, firstAttemptAt, blockedUntil },
        create: { key, count, firstAttemptAt, blockedUntil },
      })
    }),
  )
}

export async function clearMobileLoginFailures(
  ipAddress: string,
  email: string,
): Promise<void> {
  await prisma.loginRateLimit.deleteMany({
    where: { key: { in: getKeys(ipAddress, email).map(({ key }) => key) } },
  })
}