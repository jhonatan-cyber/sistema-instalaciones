import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const authMock = vi.fn()
const registerPushSubscriptionWithPrismaMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/notifications/interface/api/notifications", () => ({
  registerPushSubscriptionWithPrisma: registerPushSubscriptionWithPrismaMock,
}))

vi.mock("@/modules/notifications/domain/notification", () => ({
  isNotificationDomainError: vi.fn(() => false),
}))

describe("/api/push/subscribe", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates push subscription registration to the notifications module", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    registerPushSubscriptionWithPrismaMock.mockResolvedValueOnce({ id: "sub-1" })

    const { POST } = await import("./route")
    const request = new Request("http://localhost/api/push/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        subscription: {
          endpoint: "https://example.com/subscription",
          keys: {
            p256dh: "key-1",
            auth: "auth-1",
          },
        },
      }),
    }) as unknown as NextRequest

    const response = await POST(request)

    expect(response.status).toBe(200)
    expect(registerPushSubscriptionWithPrismaMock).toHaveBeenCalledWith(
      {
        subscription: {
          endpoint: "https://example.com/subscription",
          keys: {
            p256dh: "key-1",
            auth: "auth-1",
          },
        },
      },
      "user-1",
    )
  })
})
