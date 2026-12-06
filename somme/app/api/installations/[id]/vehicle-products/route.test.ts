import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requirePermissionMock = vi.fn()
const isPermissionErrorMock = vi.fn(() => false)
const getCurrentUserForAuthWithPrismaMock = vi.fn()
const listInstallationVehicleProductsWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: isPermissionErrorMock,
}))

vi.mock("@/modules/users/interface/api/users", () => ({
  getCurrentUserForAuthWithPrisma: getCurrentUserForAuthWithPrismaMock,
}))

vi.mock("@/modules/installations/interface/api/installations", () => ({
  listInstallationVehicleProductsWithPrisma: listInstallationVehicleProductsWithPrismaMock,
}))

describe("/api/installations/[id]/vehicle-products", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1" })
    getCurrentUserForAuthWithPrismaMock.mockResolvedValue({ isAdmin: false })
  })

  it("delegates vehicle product resolution to the installations module", async () => {
    listInstallationVehicleProductsWithPrismaMock.mockResolvedValueOnce([])

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/installations/inst-1/vehicle-products") as unknown as NextRequest,
      { params: Promise.resolve({ id: "inst-1" }) },
    )

    expect(response.status).toBe(200)
    expect(listInstallationVehicleProductsWithPrismaMock).toHaveBeenCalledWith("inst-1", {
      userId: "user-1",
      isAdmin: false,
    })
  })
})
