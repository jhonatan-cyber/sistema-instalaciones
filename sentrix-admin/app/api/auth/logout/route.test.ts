import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const authMock = vi.fn()
const logoutWithPrismaMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/auth/interface/api/auth", () => ({
  logoutWithPrisma: logoutWithPrismaMock,
}))

describe("/api/auth/logout", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates logout to the auth module and clears the cookie", async () => {
    authMock.mockResolvedValueOnce({
      user: {
        id: "user-1",
      },
    })

    const { POST } = await import("./route")
    const request = {
      cookies: {
        get: vi.fn((name: string) =>
          name === "sessionId" ? { value: "session-1" } : undefined,
        ),
      },
    } as unknown as NextRequest

    const response = await POST(request)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ success: true })
    expect(logoutWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-1",
      sessionId: "session-1",
    })
    expect(response.headers.get("set-cookie")).toContain("sessionId=")
  })
})
