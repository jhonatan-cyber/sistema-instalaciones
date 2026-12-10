import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const authMock = vi.fn()
const getCurrentUserProfileWithPrismaMock = vi.fn()
const updateCurrentUserProfileWithPrismaMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/users/interface/api/users", () => ({
  getCurrentUserProfileWithPrisma: getCurrentUserProfileWithPrismaMock,
  updateCurrentUserProfileWithPrisma: updateCurrentUserProfileWithPrismaMock,
}))

vi.mock("@/modules/users/domain/user", () => ({
  isUserAlreadyExistsError: vi.fn(() => false),
  isUserDomainError: vi.fn(() => false),
  isUserNotFoundError: vi.fn(() => false),
}))

describe("/api/users/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates GET to the users profile use case", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    getCurrentUserProfileWithPrismaMock.mockResolvedValueOnce({ id: "user-1" })

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/users/profile") as unknown as NextRequest)

    expect(response.status).toBe(200)
    expect(getCurrentUserProfileWithPrismaMock).toHaveBeenCalledWith("user-1")
  })

  it("delegates PATCH to the users profile use case", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    updateCurrentUserProfileWithPrismaMock.mockResolvedValueOnce({ id: "user-1" })

    const { PATCH } = await import("./route")
    const request = new Request("http://localhost/api/users/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        firstName: "Ana",
        lastName: "Perez",
        email: "ana@example.com",
        phone: "123456",
        address: "Zona Sur",
        ci: "123",
      }),
    }) as unknown as NextRequest

    const response = await PATCH(request)

    expect(response.status).toBe(200)
    expect(updateCurrentUserProfileWithPrismaMock).toHaveBeenCalledWith("user-1", {
      firstName: "Ana",
      lastName: "Perez",
      email: "ana@example.com",
      phone: "123456",
      address: "Zona Sur",
      ci: "123",
    })
  })
})
