import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getUserPrivacySettingsWithPrismaMock = vi.fn()
const updateUserPrivacySettingsWithPrismaMock = vi.fn()
const authMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/users/interface/api/users", () => ({
  getUserPrivacySettingsWithPrisma: getUserPrivacySettingsWithPrismaMock,
  updateUserPrivacySettingsWithPrisma: updateUserPrivacySettingsWithPrismaMock,
}))

describe("/api/users/privacy-settings", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates GET to the users module", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    getUserPrivacySettingsWithPrismaMock.mockResolvedValueOnce({ dataExport: true })

    const { GET } = await import("./route")
    const request = new Request(
      "http://localhost/api/users/privacy-settings",
    ) as unknown as NextRequest

    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(getUserPrivacySettingsWithPrismaMock).toHaveBeenCalledWith("user-1")
  })

  it("delegates PATCH to the users module", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    updateUserPrivacySettingsWithPrismaMock.mockResolvedValueOnce({ dataExport: false })

    const { PATCH } = await import("./route")
    const request = new Request("http://localhost/api/users/privacy-settings", {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        dataExport: false,
        dataRetention: 365,
        sessionTimeout: 30,
        passwordChangeDays: 90,
        profileVisibility: "team",
        twoFactorEnabled: false,
        requirePasswordChange: false,
        showEmail: false,
        showPhone: false,
        dataSharing: false,
        loginNotifications: true,
        suspiciousActivityAlert: true,
        sessionManagement: true,
        accountDeletion: false,
      }),
    }) as unknown as NextRequest

    const response = await PATCH(request)

    expect(response.status).toBe(200)
    expect(updateUserPrivacySettingsWithPrismaMock).toHaveBeenCalledWith("user-1", {
      dataExport: false,
      dataRetention: 365,
      sessionTimeout: 30,
      passwordChangeDays: 90,
      profileVisibility: "team",
      twoFactorEnabled: false,
      requirePasswordChange: false,
      showEmail: false,
      showPhone: false,
      dataSharing: false,
      loginNotifications: true,
      suspiciousActivityAlert: true,
      sessionManagement: true,
      accountDeletion: false,
    })
  })
})
