import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requirePermissionMock = vi.fn()
const getUserWithPrismaMock = vi.fn()
const updateManagedUserWithPrismaMock = vi.fn()
const deleteManagedUserWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (r: unknown) => r instanceof Error && "status" in r,
}))

vi.mock("@/modules/users/interface/api/users", () => ({
  getUserWithPrisma: getUserWithPrismaMock,
  updateManagedUserWithPrisma: updateManagedUserWithPrismaMock,
  deleteManagedUserWithPrisma: deleteManagedUserWithPrismaMock,
}))

vi.mock("@/modules/users/domain/user", () => ({
  isUserAlreadyExistsError: vi.fn(() => false),
  isUserDomainError: vi.fn(() => false),
  isUserNotFoundError: vi.fn(() => false),
}))

describe("/api/users/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates GET to the users module", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    getUserWithPrismaMock.mockResolvedValueOnce({ id: "user-1" })

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/users/user-1") as unknown as NextRequest,
      { params: Promise.resolve({ id: "user-1" }) },
    )

    expect(response.status).toBe(200)
    expect(getUserWithPrismaMock).toHaveBeenCalledWith("user-1")
  })

  it("delegates PUT to the users module", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    updateManagedUserWithPrismaMock.mockResolvedValueOnce({ id: "user-1" })

    const { PUT } = await import("./route")
    const request = new Request("http://localhost/api/users/user-1", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        firstName: "Ana",
        lastName: "Perez",
        email: "ana@example.com",
      }),
    }) as unknown as NextRequest

    const response = await PUT(request, { params: Promise.resolve({ id: "user-1" }) })

    expect(response.status).toBe(200)
    expect(updateManagedUserWithPrismaMock).toHaveBeenCalledWith("user-1", {
      firstName: "Ana",
      lastName: "Perez",
      email: "ana@example.com",
    })
  })

  it("delegates DELETE to the users module", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    deleteManagedUserWithPrismaMock.mockResolvedValueOnce(undefined)

    const { DELETE } = await import("./route")
    const response = await DELETE(
      new Request("http://localhost/api/users/user-1", {
        method: "DELETE",
      }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "user-1" }) },
    )

    expect(response.status).toBe(200)
    expect(deleteManagedUserWithPrismaMock).toHaveBeenCalledWith("user-1")
  })
})
