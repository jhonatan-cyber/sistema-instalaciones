import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const authMock = vi.fn()
const sendTestNotificationWithPrismaMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/notifications/interface/api/notifications", () => ({
  sendTestNotificationWithPrisma: sendTestNotificationWithPrismaMock,
}))

describe("/api/test-notification", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates test notification sending to the notifications module", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    sendTestNotificationWithPrismaMock.mockResolvedValueOnce({
      success: true,
      user: { id: "user-1", email: "a@a.com", name: "Ana Perez" },
      subscriptions: 1,
      pushResult: { success: true, sent: 1, failed: 0 },
      notificationId: "notif-1",
    })

    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/test-notification", {
        method: "POST",
      }) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(sendTestNotificationWithPrismaMock).toHaveBeenCalledWith("user-1")
  })
})
