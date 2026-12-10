import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const authMock = vi.fn()
const authorizePusherChannelWithPrismaMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/auth/interface/api/auth", () => ({
  authorizePusherChannelWithPrisma: authorizePusherChannelWithPrismaMock,
}))

vi.mock("@/modules/auth/domain/auth", () => ({
  InvalidRealtimeChannelParamsError: class InvalidRealtimeChannelParamsError extends Error {},
  InvalidSessionError: class InvalidSessionError extends Error {},
  UnauthorizedChannelError: class UnauthorizedChannelError extends Error {},
}))

describe("/api/pusher-auth", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates realtime channel authorization to the auth module", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    authorizePusherChannelWithPrismaMock.mockResolvedValueOnce({ auth: "token" })

    const { POST } = await import("./route")
    const request = {
      cookies: {
        get: vi.fn((name: string) =>
          name === "sessionId" ? { value: "session-1" } : undefined,
        ),
      },
      text: async () => "socket_id=123.456&channel_name=private-user-user-1",
    } as unknown as NextRequest

    const response = await POST(request)

    expect(response.status).toBe(200)
    expect(authorizePusherChannelWithPrismaMock).toHaveBeenCalledWith({
      sessionId: "session-1",
      socketId: "123.456",
      channelName: "private-user-user-1",
    })
  })
})
