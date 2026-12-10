import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const authMock = vi.fn()
const listActiveSessionsWithPrismaMock = vi.fn()
const revokeSessionWithPrismaMock = vi.fn()
const revokeOtherSessionsWithPrismaMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/auth/interface/api/auth", () => ({
  listActiveSessionsWithPrisma: listActiveSessionsWithPrismaMock,
  revokeSessionWithPrisma: revokeSessionWithPrismaMock,
  revokeOtherSessionsWithPrisma: revokeOtherSessionsWithPrismaMock,
}))

vi.mock("@/modules/auth/domain/auth", () => ({
  SessionNotFoundError: class SessionNotFoundError extends Error {},
  CurrentSessionRevokeError: class CurrentSessionRevokeError extends Error {},
}))

function createAuthedRequest(init: { method?: string; body?: unknown; authorization?: string; cookieSessionId?: string | null } = {}) {
  return {
    method: init.method,
    headers: {
      get: vi.fn((name: string) => name.toLowerCase() === "authorization" ? init.authorization ?? null : null),
    },
    cookies: {
      get: vi.fn((name: string) =>
        name === "sessionId" && init.cookieSessionId !== null
          ? { value: init.cookieSessionId ?? "current-session" }
          : undefined,
      ),
    },
    json: async () => init.body ?? {},
  } as unknown as NextRequest
}

describe("/api/sessions/active", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("lists active sessions through the auth module", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    listActiveSessionsWithPrismaMock.mockResolvedValueOnce({
      success: true,
      data: [{ id: "session-1" }],
    })

    const { GET } = await import("./route")
    const response = await GET(createAuthedRequest())

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      success: true,
      data: [{ id: "session-1" }],
    })
    expect(listActiveSessionsWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-1",
      currentSessionId: "current-session",
    })
  })

  it("uses the mobile bearer token as the current session when listing sessions", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    listActiveSessionsWithPrismaMock.mockResolvedValueOnce({ success: true, data: [] })

    const { GET } = await import("./route")
    const response = await GET(createAuthedRequest({
      authorization: "Bearer mobile-session",
      cookieSessionId: null,
    }))

    expect(response.status).toBe(200)
    expect(listActiveSessionsWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-1",
      currentSessionId: "mobile-session",
    })
  })

  it("returns 400 when deleting a session without sessionId", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })

    const { DELETE } = await import("./route")
    const response = await DELETE(createAuthedRequest({ method: "DELETE", body: {} }))

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: "Session ID es requerido",
    })
  })

  it("revokes other sessions through the auth module", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    revokeOtherSessionsWithPrismaMock.mockResolvedValueOnce({
      success: true,
      message: "Se cerraron 2 sesión(es) exitosamente",
    })

    const { POST } = await import("./route")
    const response = await POST(createAuthedRequest({ method: "POST" }))

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      success: true,
      message: "Se cerraron 2 sesión(es) exitosamente",
    })
    expect(revokeOtherSessionsWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-1",
      currentSessionId: "current-session",
    })
  })

  it("allows mobile users to revoke other sessions using their bearer token", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    revokeOtherSessionsWithPrismaMock.mockResolvedValueOnce({ success: true })

    const { POST } = await import("./route")
    const response = await POST(createAuthedRequest({
      method: "POST",
      authorization: "Bearer mobile-session",
      cookieSessionId: null,
    }))

    expect(response.status).toBe(200)
    expect(revokeOtherSessionsWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-1",
      currentSessionId: "mobile-session",
    })
  })
})
