import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getUserSettingsWithPrismaMock = vi.fn()
const updateUserSettingsWithPrismaMock = vi.fn()
const resetUserSettingsWithPrismaMock = vi.fn()
const authMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/users/interface/api/users", () => ({
  getUserSettingsWithPrisma: getUserSettingsWithPrismaMock,
  updateUserSettingsWithPrisma: updateUserSettingsWithPrismaMock,
  resetUserSettingsWithPrisma: resetUserSettingsWithPrismaMock,
}))

describe("/api/users/settings", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: "user-1" } })
  })

  it("delegates GET to the users module", async () => {
    getUserSettingsWithPrismaMock.mockResolvedValueOnce({ privacy: {} })

    const { GET } = await import("./route")
    const request = new Request("http://localhost/api/users/settings") as unknown as NextRequest

    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(getUserSettingsWithPrismaMock).toHaveBeenCalledWith("user-1")
  })

  it("delegates PATCH to the users module", async () => {
    updateUserSettingsWithPrismaMock.mockResolvedValueOnce({ appearance: { theme: "dark" } })

    const { PATCH } = await import("./route")
    const request = new Request("http://localhost/api/users/settings", {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        appearance: {
          theme: "dark",
        },
      }),
    }) as unknown as NextRequest

    const response = await PATCH(request)

    expect(response.status).toBe(200)
    expect(updateUserSettingsWithPrismaMock).toHaveBeenCalledWith("user-1", {
      appearance: {
        theme: "dark",
      },
    })
  })

  it("delegates DELETE to the users module", async () => {
    resetUserSettingsWithPrismaMock.mockResolvedValueOnce({})

    const { DELETE } = await import("./route")
    const request = new Request("http://localhost/api/users/settings", {
      method: "DELETE",
    }) as unknown as NextRequest

    const response = await DELETE(request)

    expect(response.status).toBe(200)
    expect(resetUserSettingsWithPrismaMock).toHaveBeenCalledWith("user-1")
  })
})
