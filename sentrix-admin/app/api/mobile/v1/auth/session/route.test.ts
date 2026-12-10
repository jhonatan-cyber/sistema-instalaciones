import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const authMock = vi.fn()
const logoutWithPrismaMock = vi.fn()
const loggerErrorMock = vi.fn()

vi.mock("@/lib/auth", () => ({ auth: authMock }))
vi.mock("@/modules/auth/interface/api/auth", () => ({ logoutWithPrisma: logoutWithPrismaMock }))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))

function createRequest(token?: string) {
  return {
    headers: new Headers(token ? { authorization: `Bearer ${token}` } : {}),
  } as NextRequest
}

describe("/api/mobile/v1/auth/session", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns the authenticated user for a valid bearer session", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1", email: "owner@somme.test" } })
    const { GET } = await import("./route")
    const response = await GET(createRequest("mobile-session-1"))

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      user: { id: "user-1", email: "owner@somme.test" },
    })
  })

  it("rejects an expired or revoked session", async () => {
    authMock.mockResolvedValueOnce(null)
    const { GET } = await import("./route")
    const response = await GET(createRequest("expired-session"))

    expect(response.status).toBe(401)
  })

  it("revokes the bearer session on logout", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    logoutWithPrismaMock.mockResolvedValueOnce({ success: true })
    const { DELETE } = await import("./route")
    const response = await DELETE(createRequest("mobile-session-1"))

    expect(response.status).toBe(200)
    expect(logoutWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-1",
      sessionId: "mobile-session-1",
    })
  })
})