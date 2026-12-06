import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getClientIPMock = vi.fn()
const loginWithPrismaMock = vi.fn()
const getMobileLoginRetryAfterMock = vi.fn()
const recordMobileLoginFailureMock = vi.fn()
const clearMobileLoginFailuresMock = vi.fn()
const loggerErrorMock = vi.fn()
const loggerInfoMock = vi.fn()
const loggerWarnMock = vi.fn()

vi.mock("@/lib/session-utils", () => ({ getClientIP: getClientIPMock }))
vi.mock("@/modules/auth/interface/api/auth", () => ({ loginWithPrisma: loginWithPrismaMock }))
vi.mock("@/lib/server/mobile-login-rate-limit", () => ({
  getMobileLoginRetryAfter: getMobileLoginRetryAfterMock,
  recordMobileLoginFailure: recordMobileLoginFailureMock,
  clearMobileLoginFailures: clearMobileLoginFailuresMock,
}))
vi.mock("@/lib/server/logger", () => ({
  logger: { error: loggerErrorMock, info: loggerInfoMock, warn: loggerWarnMock },
}))

function createRequest(body: unknown) {
  return {
    json: vi.fn().mockResolvedValue(body),
    headers: { get: vi.fn((name: string) => (name === "user-agent" ? "Somme test" : null)) },
  } as unknown as NextRequest
}

describe("POST /api/mobile/v1/auth/login", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getClientIPMock.mockReturnValue("127.0.0.1")
    getMobileLoginRetryAfterMock.mockResolvedValue(null)
  })

  it("returns a bearer token and a safe user profile for valid credentials", async () => {
    loginWithPrismaMock.mockResolvedValueOnce({
      sessionId: "mobile-session-1",
      expiresAt: "2026-12-03T00:00:00.000Z",
      user: {
        id: "user-1",
        email: "owner@somme.test",
        firstName: "Sofia",
        lastName: "Owner",
        role: "owner",
        branchId: "branch-1",
        ci: "sensitive-ci",
        phone: "sensitive-phone",
      },
    })

    const { POST } = await import("./route")
    const response = await POST(createRequest({ email: " Owner@Somme.test ", password: "secret" }))

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      token: "mobile-session-1",
      expiresAt: "2026-12-03T00:00:00.000Z",
      user: {
        id: "user-1",
        email: "owner@somme.test",
        firstName: "Sofia",
        lastName: "Owner",
        role: "owner",
        branchId: "branch-1",
      },
    })
    expect(response.headers.get("set-cookie")).toBeNull()
    expect(loginWithPrismaMock).toHaveBeenCalledWith({
      email: "owner@somme.test",
      password: "secret",
      userAgent: "Somme test",
      ipAddress: "127.0.0.1",
    })
    expect(clearMobileLoginFailuresMock).toHaveBeenCalledWith("127.0.0.1", "owner@somme.test")
  })

  it("rejects malformed credentials without calling the authentication use case", async () => {
    const { POST } = await import("./route")
    const response = await POST(createRequest({ email: "", password: "" }))

    expect(response.status).toBe(400)
    expect(loginWithPrismaMock).not.toHaveBeenCalled()
  })

  it("returns a generic authentication error and records failed attempts", async () => {
    loginWithPrismaMock.mockRejectedValueOnce({ name: "InvalidCredentialsError" })
    const { POST } = await import("./route")
    const response = await POST(createRequest({ email: "owner@somme.test", password: "wrong" }))

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: "Credenciales invalidas" })
    expect(recordMobileLoginFailureMock).toHaveBeenCalledWith("127.0.0.1", "owner@somme.test")
  })

  it("rejects attempts while the shared login rate limit is active", async () => {
    getMobileLoginRetryAfterMock.mockResolvedValueOnce(45)
    const { POST } = await import("./route")
    const response = await POST(createRequest({ email: "owner@somme.test", password: "secret" }))

    expect(response.status).toBe(429)
    expect(response.headers.get("Retry-After")).toBe("45")
    expect(loginWithPrismaMock).not.toHaveBeenCalled()
  })
})