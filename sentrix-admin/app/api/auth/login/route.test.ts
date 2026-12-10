import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  InvalidCredentialsError,
  UserInactiveError,
} from "@/modules/auth/domain/auth"

const getClientIPMock = vi.fn()
const loginWithPrismaMock = vi.fn()
const loggerErrorMock = vi.fn()
const loggerInfoMock = vi.fn()
const loggerWarnMock = vi.fn()

vi.mock("@/lib/session-utils", () => ({
  getClientIP: getClientIPMock,
}))

vi.mock("@/modules/auth/interface/api/auth", () => ({
  loginWithPrisma: loginWithPrismaMock,
}))

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/server/logger", () => ({
  logger: {
    error: loggerErrorMock,
    info: loggerInfoMock,
    warn: loggerWarnMock,
  },
}))

describe("/api/auth/login", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    getClientIPMock.mockReturnValue("127.0.0.1")
  })

  it("returns 401 for invalid credentials", async () => {
    loginWithPrismaMock.mockRejectedValueOnce(new InvalidCredentialsError())
    const { POST } = await import("./route")

    const request = {
      json: vi.fn().mockResolvedValue({
        email: "user@test.com",
        password: "wrong-pass",
      }),
      headers: {
        get: vi.fn((name: string) =>
          name === "user-agent" ? "test-agent" : null,
        ),
      },
    } as unknown as NextRequest

    const response = await POST(request)
    await expect(response.json()).resolves.toEqual({
      error: "Credenciales invalidas",
    })
    expect(response.status).toBe(401)
  })

  it("returns the same 401 response for inactive users (anti-enumeration)", async () => {
    loginWithPrismaMock.mockRejectedValueOnce(new UserInactiveError())
    const { POST } = await import("./route")

    const request = {
      json: vi.fn().mockResolvedValue({
        email: "inactive@test.com",
        password: "pass",
      }),
      headers: {
        get: vi.fn((name: string) =>
          name === "user-agent" ? "test-agent" : null,
        ),
      },
    } as unknown as NextRequest

    const response = await POST(request)
    await expect(response.json()).resolves.toEqual({
      error: "Credenciales invalidas",
    })
    expect(response.status).toBe(401)
  })

  it("rate-limits after repeated invalid attempts for same ip+email", async () => {
    loginWithPrismaMock.mockRejectedValue(new InvalidCredentialsError())
    const { POST } = await import("./route")

    const request = {
      json: vi.fn().mockResolvedValue({
        email: "user@test.com",
        password: "wrong-pass",
      }),
      headers: {
        get: vi.fn((name: string) =>
          name === "user-agent" ? "test-agent" : null,
        ),
      },
    } as unknown as NextRequest

    for (let i = 0; i < 5; i += 1) {
      const response = await POST(request)
      expect(response.status).toBe(401)
    }

    const blockedResponse = await POST(request)
    expect(blockedResponse.status).toBe(429)
    expect(blockedResponse.headers.get("Retry-After")).toBeTruthy()
    await expect(blockedResponse.json()).resolves.toEqual({
      error: "Demasiados intentos. Intenta nuevamente mas tarde.",
    })
  })
})
