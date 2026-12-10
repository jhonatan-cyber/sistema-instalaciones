import { beforeEach, describe, expect, it, vi } from "vitest"
import { CashDomainError } from "@/modules/cash/domain/errors"

const listCashRecordSalesWithPrismaMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/cash/interface/api/list-cash-record-sales", () => ({
  listCashRecordSalesWithPrisma: listCashRecordSalesWithPrismaMock,
}))

describe("GET /api/cash-records/[id]/sales", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns sales for a cash record", async () => {
    listCashRecordSalesWithPrismaMock.mockResolvedValueOnce([{ id: "sale-1" }])

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/cash-records/cash-1/sales") as any, {
      params: Promise.resolve({ id: "cash-1" }),
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual([{ id: "sale-1" }])
    expect(listCashRecordSalesWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), "cash-1")
  })

  it("maps cash domain errors", async () => {
    listCashRecordSalesWithPrismaMock.mockRejectedValueOnce(
      new CashDomainError("Registro de caja no encontrado", 404),
    )

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/cash-records/cash-1/sales") as any, {
      params: Promise.resolve({ id: "cash-1" }),
    })

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({
      error: "Registro de caja no encontrado",
    })
  })
})
