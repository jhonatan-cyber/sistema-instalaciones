import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  requirePermissionMock,
  resolveMobileBranchIdMock,
  getOpenCashRecordMock,
  createCashRecordMock,
  listCashRecordsMock,
  loggerErrorMock,
} = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  resolveMobileBranchIdMock: vi.fn(),
  getOpenCashRecordMock: vi.fn(),
  createCashRecordMock: vi.fn(),
  listCashRecordsMock: vi.fn(),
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
vi.mock("@/modules/cash/interface/api/create-cash-record", () => ({
  createCashRecordWithPrisma: createCashRecordMock,
}))
vi.mock("@/modules/cash/interface/api/list-cash-records", () => ({
  listCashRecordsWithPrisma: listCashRecordsMock,
}))
vi.mock("../_lib/branch-access", () => ({ resolveMobileBranchId: resolveMobileBranchIdMock }))

describe("/api/mobile/v1/cash-records", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "owner" })
    resolveMobileBranchIdMock.mockResolvedValue("branch-1")
    getOpenCashRecordMock.mockResolvedValue({ isOpen: false })
    createCashRecordMock.mockResolvedValue({ id: "cash-1", status: "open" })
    listCashRecordsMock.mockResolvedValue([])
  })

  it("opens cash for the session user and resolved branch", async () => {
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/cash-records", {
        method: "POST",
        body: JSON.stringify({ openingBalance: 100, userId: "attacker-user", branchId: "branch-1" }),
      }) as NextRequest,
    )

    expect(response.status).toBe(201)
    expect(createCashRecordMock).toHaveBeenCalledWith(
      { client: "test" },
      expect.objectContaining({
        openingBalance: 100,
        userId: "user-1",
        branchId: "branch-1",
        status: "open",
      }),
    )
  })

  it("rejects opening a second cash register for the same branch", async () => {
    getOpenCashRecordMock.mockResolvedValueOnce({ isOpen: true, cashRecord: { id: "cash-1" } })
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/cash-records", {
        method: "POST",
        body: JSON.stringify({ openingBalance: 100, branchId: "branch-1" }),
      }) as NextRequest,
    )

    expect(response.status).toBe(409)
    expect(createCashRecordMock).not.toHaveBeenCalled()
  })

  it("rejects a cash history date range where the start is after the end", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/cash-records?startDate=2026-11-30&endDate=2026-11-03") as NextRequest,
    )

    expect(response.status).toBe(400)
    expect(listCashRecordsMock).not.toHaveBeenCalled()
  })

  it("rejects invalid calendar dates in the cash history range", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/cash-records?startDate=2026-02-31") as NextRequest,
    )

    expect(response.status).toBe(400)
    expect(listCashRecordsMock).not.toHaveBeenCalled()
  })

  it("passes a valid date range to the cash history query", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "https://somme.test/api/mobile/v1/cash-records?startDate=2026-11-03&endDate=2026-11-30",
      ) as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(listCashRecordsMock).toHaveBeenCalledWith(
      { client: "test" },
      expect.objectContaining({
        branchId: "branch-1",
        startDate: "2026-11-03",
        endDate: "2026-11-30",
      }),
    )
  })
})