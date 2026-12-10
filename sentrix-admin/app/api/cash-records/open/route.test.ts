import type { NextRequest } from "next/server"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getOpenCashRecordWithPrismaMock = vi.fn()
const requirePermissionMock = vi.fn()
const findUserMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: findUserMock } },
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (r: unknown) => r instanceof Response,
}))

vi.mock("@/modules/cash/interface/api/get-open-cash-record", () => ({
  getOpenCashRecordWithPrisma: getOpenCashRecordWithPrismaMock,
}))

describe("GET /api/cash-records/open", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns open cash status through the use case adapter", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    getOpenCashRecordWithPrismaMock.mockResolvedValueOnce({
      isOpen: true,
      cashRecord: { id: "cash-1" },
    })

    const { GET } = await import("./route")
    const response = await GET(new Request(
      "http://localhost/api/cash-records/open?branchId=branch-1&userId=user-1",
    ) as unknown as NextRequest)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      isOpen: true,
      cashRecord: { id: "cash-1" },
    })
    expect(getOpenCashRecordWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      branchId: "branch-1",
      userId: "user-1",
    })
  })

  it("maps cash domain errors", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    getOpenCashRecordWithPrismaMock.mockRejectedValueOnce(
      new CashDomainError("Registro de caja no encontrado", 404),
    )

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/cash-records/open?branchId=branch-1") as unknown as NextRequest,
    )

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({
      error: "Registro de caja no encontrado",
    })
  })

  it("checks only the assigned branch for sales users", async () => {
    requirePermissionMock
      .mockResolvedValueOnce(Response.json({}, { status: 403 }))
      .mockResolvedValueOnce({ userId: "sales-user" })
    findUserMock.mockResolvedValueOnce({ branchId: "assigned-branch" })
    getOpenCashRecordWithPrismaMock.mockResolvedValueOnce({
      isOpen: true,
      message: "Caja abierta",
      cashRecord: { id: "private-cash-data" },
    })

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/cash-records/open?checkOnly=true&branchId=other-branch",
      ) as unknown as NextRequest,
    )

    await expect(response.json()).resolves.toEqual({
      isOpen: true,
      message: "Caja abierta",
    })
    expect(getOpenCashRecordWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      { branchId: "assigned-branch", userId: null },
    )
  })
})
