import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const authMock = vi.fn()
const changeUserPasswordWithPrismaMock = vi.fn()
const loggerInfoMock = vi.fn()
const loggerErrorMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/users/interface/api/users", () => ({
  changeUserPasswordWithPrisma: changeUserPasswordWithPrismaMock,
}))

vi.mock("@/lib/server/logger", () => ({
  logger: {
    info: loggerInfoMock,
    error: loggerErrorMock,
  },
}))

describe("/api/users/change-password", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates password changes to the users module", async () => {
    authMock.mockResolvedValueOnce({
      user: {
        id: "user-1",
      },
    })

    const { POST } = await import("./route")
    const request = new Request("http://localhost/api/users/change-password", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        currentPassword: "Actual123",
        newPassword: "NuevaClave123",
      }),
    }) as unknown as NextRequest

    const response = await POST(request)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      requiresReauth: true,
    })
    expect(changeUserPasswordWithPrismaMock).toHaveBeenCalledWith(
      "user-1",
      "Actual123",
      "NuevaClave123",
    )
    expect(response.headers.get("set-cookie")).toContain("sessionId=")
  })
})
