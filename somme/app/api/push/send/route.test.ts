import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const authMock = vi.fn()
const sendDirectPushWithPrismaMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/notifications/interface/api/notifications", () => ({
  sendDirectPushWithPrisma: sendDirectPushWithPrismaMock,
}))

vi.mock("@/modules/notifications/domain/notification", () => ({
  isNotificationDomainError: vi.fn(() => false),
}))

describe("/api/push/send", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates direct push sending to the notifications module", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    sendDirectPushWithPrismaMock.mockResolvedValueOnce({
      success: true,
      sent: 1,
      failed: 0,
      notificationId: "push_user-1_1",
    })

    const { POST } = await import("./route")
    const request = new Request("http://localhost/api/push/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        userId: "user-2",
        title: "Nueva venta",
        body: "Se completo la venta",
        url: "/sales/1",
      }),
    }) as unknown as NextRequest

    const response = await POST(request)

    expect(response.status).toBe(200)
    expect(sendDirectPushWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-2",
      title: "Nueva venta",
      body: "Se completo la venta",
      url: "/sales/1",
    })
  })
})
