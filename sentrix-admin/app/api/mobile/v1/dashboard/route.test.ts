import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requirePermissionMock = vi.fn()
const resolveMobileBranchIdMock = vi.fn()
const getDashboardStatsWithPrismaMock = vi.fn()
const loggerErrorMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/prisma", () => ({ prisma: { client: "test" } }))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("@/modules/reports/interface/api/get-dashboard-stats", () => ({
  getDashboardStatsWithPrisma: getDashboardStatsWithPrismaMock,
}))
vi.mock("../_lib/branch-access", () => ({ resolveMobileBranchId: resolveMobileBranchIdMock }))

describe("GET /api/mobile/v1/dashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "admin" })
    resolveMobileBranchIdMock.mockResolvedValue("branch-1")
    getDashboardStatsWithPrismaMock.mockResolvedValue({ todaySalesTotal: 125 })
  })

  it("requires dashboard permission and requests stats for the authorized branch", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/dashboard?branchId=branch-1") as NextRequest,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ todaySalesTotal: 125 })
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "dashboard", "view")
    expect(resolveMobileBranchIdMock).toHaveBeenCalledWith(
      { userId: "user-1", userRole: "admin" },
      "branch-1",
    )
    expect(getDashboardStatsWithPrismaMock).toHaveBeenCalledWith(
      { client: "test" },
      "branch-1",
    )
  })

  it("does not run stats for unauthenticated or unauthorized users", async () => {
    requirePermissionMock.mockResolvedValueOnce(Response.json({ error: "Forbidden" }, { status: 403 }))
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/dashboard") as NextRequest,
    )

    expect(response.status).toBe(403)
    expect(getDashboardStatsWithPrismaMock).not.toHaveBeenCalled()
  })
})