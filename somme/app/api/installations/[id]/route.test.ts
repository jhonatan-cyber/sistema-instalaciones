import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requirePermissionMock = vi.fn()
const isPermissionErrorMock = vi.fn(() => false)
const getCurrentUserForAuthWithPrismaMock = vi.fn()
const getInstallationWithPrismaMock = vi.fn()
const updateInstallationFromUnknownWithPrismaMock = vi.fn()
const deleteInstallationWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: isPermissionErrorMock,
}))

vi.mock("@/modules/users/interface/api/users", () => ({
  getCurrentUserForAuthWithPrisma: getCurrentUserForAuthWithPrismaMock,
}))

vi.mock("@/modules/installations/interface/api/installations", () => ({
  getInstallationWithPrisma: getInstallationWithPrismaMock,
  updateInstallationFromUnknownWithPrisma: updateInstallationFromUnknownWithPrismaMock,
  deleteInstallationWithPrisma: deleteInstallationWithPrismaMock,
}))

describe("/api/installations/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1" })
  })

  it("delegates GET access-aware retrieval to the installations module", async () => {
    getCurrentUserForAuthWithPrismaMock.mockResolvedValueOnce({ isAdmin: false })
    getInstallationWithPrismaMock.mockResolvedValueOnce({ id: "inst-1" })

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/installations/inst-1") as unknown as NextRequest,
      { params: Promise.resolve({ id: "inst-1" }) },
    )

    expect(response.status).toBe(200)
    expect(getInstallationWithPrismaMock).toHaveBeenCalledWith("inst-1", {
      userId: "user-1",
      isAdmin: false,
    })
  })

  it("delegates PATCH parsing and update to the installations module", async () => {
    updateInstallationFromUnknownWithPrismaMock.mockResolvedValueOnce({ id: "inst-1" })

    const { PATCH } = await import("./route")
    const request = new Request("http://localhost/api/installations/inst-1", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        status: "completada",
        usedProducts: '[{"productId":"p1"}]',
      }),
    }) as unknown as NextRequest

    const response = await PATCH(request, { params: Promise.resolve({ id: "inst-1" }) })

    expect(response.status).toBe(200)
    expect(updateInstallationFromUnknownWithPrismaMock).toHaveBeenCalledWith(
      "inst-1",
      {
        status: "completada",
        usedProducts: '[{"productId":"p1"}]',
      },
      "user-1",
    )
  })

  it("delegates DELETE to the installations module", async () => {
    deleteInstallationWithPrismaMock.mockResolvedValueOnce(undefined)

    const { DELETE } = await import("./route")
    const response = await DELETE(
      new Request("http://localhost/api/installations/inst-1", {
        method: "DELETE",
      }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "inst-1" }) },
    )

    expect(response.status).toBe(200)
    expect(deleteInstallationWithPrismaMock).toHaveBeenCalledWith("inst-1")
  })
})
