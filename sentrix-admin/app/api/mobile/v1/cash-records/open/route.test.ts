import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { requirePermissionMock, resolveMobileBranchIdMock, getOpenCashRecordMock, loggerErrorMock } =
  vi.hoisted(() => ({
    requirePermissionMock: vi.fn(),
    resolveMobileBranchIdMock: vi.fn(),
    getOpenCashRecordMock: vi.fn(),
    loggerErrorMock: vi.fn(),
  }))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/prisma", () => ({ prisma: { client: "test" } }))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("@/modules/cash/interface/api/get-open-cash-record", () => ({
  getOpenCashRecordWithPrisma: getOpenCashRecordMock,
}))
vi.mock("../../_lib/branch-access", () => ({ resolveMobileBranchId: resolveMobileBranchIdMock }))

describe("GET /api/mobile/v1/cash-records/open", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "admin-1", userRole: "admin" })
    resolveMobileBranchIdMock.mockResolvedValue(undefined)
  })

  it("requires a selected branch instead of returning an arbitrary global open register", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/cash-records/open") as NextRequest,
    )

    expect(response.status).toBe(400)
    expect(getOpenCashRecordMock).not.toHaveBeenCalled()
  })

  it("returns the open register scoped to the selected branch", async () => {
    resolveMobileBranchIdMock.mockResolvedValueOnce("branch-1")
    getOpenCashRecordMock.mockResolvedValueOnce({ isOpen: true, cashRecord: { id: "cash-1" } })
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/cash-records/open?branchId=branch-1") as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(getOpenCashRecordMock).toHaveBeenCalledWith(
      { client: "test" },
      { branchId: "branch-1" },
    )
  })
})