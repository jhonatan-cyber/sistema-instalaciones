import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { CashDomainError } from "@/modules/cash/domain/errors"

const updateCashRecordWithPrismaMock = vi.fn()
const requirePermissionMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (r: unknown) => r instanceof Error && "status" in r,
}))

vi.mock("@/modules/cash/interface/api/update-cash-record", () => ({
  updateCashRecordWithPrisma: updateCashRecordWithPrismaMock,
}))

function createPutRequest(body: unknown) {
  return new Request("http://localhost/api/cash-records/cash-1", {
    method: "PUT",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  })
}

describe("PUT /api/cash-records/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("updates a cash record through the use case adapter", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    updateCashRecordWithPrismaMock.mockResolvedValueOnce({
      id: "cash-1",
      openingBalance: 100,
    })

    const { PUT } = await import("./route")
    const body = {
      date: "2026-04-24",
      openingBalance: 100,
      notes: "Ajuste inicial",
    }
    const response = await PUT(createPutRequest(body) as unknown as NextRequest, {
      params: Promise.resolve({ id: "cash-1" }),
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      id: "cash-1",
      openingBalance: 100,
    })
    expect(updateCashRecordWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      id: "cash-1",
      ...body,
    })
  })

  it("returns domain error status", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    updateCashRecordWithPrismaMock.mockRejectedValueOnce(
      new CashDomainError("No fields to update"),
    )

    const { PUT } = await import("./route")
    const response = await PUT(createPutRequest({}) as unknown as NextRequest, {
      params: Promise.resolve({ id: "cash-1" }),
    })

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: "No fields to update",
    })
  })
})
