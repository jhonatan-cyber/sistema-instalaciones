import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  requirePermissionMock,
  resolveMobileBranchIdMock,
  findCashRecordMock,
  closeCashRecordMock,
  previewCashRecordClosureMock,
  loggerErrorMock,
} = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  resolveMobileBranchIdMock: vi.fn(),
  findCashRecordMock: vi.fn(),
  closeCashRecordMock: vi.fn(),
  previewCashRecordClosureMock: vi.fn(),
  loggerErrorMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/prisma", () => ({
  prisma: { cashRecord: { findUnique: findCashRecordMock } },
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("@/modules/cash/interface/api/close-cash-record", () => ({
  closeCashRecordWithPrisma: closeCashRecordMock,
  previewCashRecordClosureWithPrisma: previewCashRecordClosureMock,
}))
vi.mock("../../../_lib/branch-access", () => ({
  resolveMobileBranchId: resolveMobileBranchIdMock,
}))

describe("/api/mobile/v1/cash-records/[id]/close", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "owner" })
    resolveMobileBranchIdMock.mockReset().mockResolvedValue("branch-1")
    findCashRecordMock.mockResolvedValue({ id: "cash-1", branchId: "branch-1" })
    closeCashRecordMock.mockResolvedValue({ id: "cash-1", status: "closed" })
    previewCashRecordClosureMock.mockResolvedValue({ expectedCash: 125 })
  })

  it("returns the backend expected-cash preview for an accessible cash register", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/cash-records/cash-1/close") as NextRequest,
      { params: Promise.resolve({ id: "cash-1" }) },
    )

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ expectedCash: 125 })
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "cash", "view")
    expect(resolveMobileBranchIdMock).toHaveBeenCalledWith(
      { userId: "user-1", userRole: "owner" },
      "branch-1",
    )
    expect(previewCashRecordClosureMock).toHaveBeenCalledWith(expect.any(Object), "cash-1")
  })

  it("does not calculate a preview for a cash register outside the caller's branch", async () => {
    resolveMobileBranchIdMock.mockResolvedValueOnce("branch-2")
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/cash-records/cash-1/close") as NextRequest,
      { params: Promise.resolve({ id: "cash-1" }) },
    )

    expect(response.status).toBe(403)
    expect(previewCashRecordClosureMock).not.toHaveBeenCalled()
  })

  it("closes only a cash register in the caller's branch and attributes the closer to the session", async () => {
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/cash-records/cash-1/close", {
        method: "POST",
        body: JSON.stringify({ finalCashCount: 125, closedByUserId: "attacker-user" }),
      }) as NextRequest,
      { params: Promise.resolve({ id: "cash-1" }) },
    )

    expect(response.status).toBe(200)
    expect(resolveMobileBranchIdMock).toHaveBeenCalledWith(
      { userId: "user-1", userRole: "owner" },
      "branch-1",
    )
    expect(closeCashRecordMock).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        cashRecordId: "cash-1",
        finalCashCount: 125,
        closedByUserId: "user-1",
        closedByLabel: "user-1",
      }),
    )
  })
})