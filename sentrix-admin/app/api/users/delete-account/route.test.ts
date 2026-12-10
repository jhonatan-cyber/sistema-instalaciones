import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const deleteOwnAccountWithPrismaMock = vi.fn()
const authMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/users/interface/api/users", () => ({
  deleteOwnAccountWithPrisma: deleteOwnAccountWithPrismaMock,
}))

vi.mock("@/modules/users/domain/user", () => ({
  isUserDomainError: vi.fn(() => false),
  isUserInvalidPasswordError: vi.fn(() => false),
  isUserNotFoundError: vi.fn(() => false),
}))

describe("/api/users/delete-account", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates account deletion to the users module", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })

    const { DELETE } = await import("./route")
    const request = new Request("http://localhost/api/users/delete-account", {
      method: "DELETE",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        password: "Clave123",
        confirmation: "DELETE_MY_ACCOUNT",
      }),
    }) as unknown as NextRequest

    const response = await DELETE(request)

    expect(response.status).toBe(200)
    expect(deleteOwnAccountWithPrismaMock).toHaveBeenCalledWith("user-1", "Clave123")
  })
})
