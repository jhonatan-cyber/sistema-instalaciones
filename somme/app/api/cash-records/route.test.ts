import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { CashDomainError } from "@/modules/cash/domain/errors"

const createCashRecordWithPrismaMock = vi.fn()
const listCashRecordsWithPrismaMock = vi.fn()
const requirePermissionMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (r: unknown) => r instanceof Error && "status" in r,
}))

vi.mock("@/modules/cash/interface/api/create-cash-record", () => ({
  createCashRecordWithPrisma: createCashRecordWithPrismaMock,
}))

vi.mock("@/modules/cash/interface/api/list-cash-records", () => ({
  listCashRecordsWithPrisma: listCashRecordsWithPrismaMock,
}))

function createPostRequest(body: unknown) {
  return new Request("http://localhost/api/cash-records", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  })
}

function createGetRequest(query: string = "") {
  return new Request(`http://localhost/api/cash-records${query}`)
}

describe("/api/cash-records", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("creates a cash record through the use case adapter", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    createCashRecordWithPrismaMock.mockResolvedValueOnce({
      id: "cash-1",
      status: "open",
    })

    const { POST } = await import("./route")
    const body = {
      date: "2026-04-24",
      openingBalance: 100,
      userId: "12345678-1234-1234-1234-123456789012",
    }
    const response = await POST(createPostRequest(body) as unknown as NextRequest)

    expect(response.status).toBe(201)
    await expect(response.json()).resolves.toEqual({
      id: "cash-1",
      status: "open",
    })
    expect(createCashRecordWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), body)
  })

  it("returns 400 for cash domain errors", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    createCashRecordWithPrismaMock.mockRejectedValueOnce(
      new CashDomainError("Invalid userId format"),
    )

    const { POST } = await import("./route")
    const response = await POST(createPostRequest({}) as unknown as NextRequest)

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: "Invalid userId format",
    })
  })

  it("lists cash records through the use case adapter", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    listCashRecordsWithPrismaMock.mockResolvedValueOnce([{ id: "cash-1" }])

    const { GET } = await import("./route")
    const response = await GET(
      createGetRequest(
        "?search=central&branchId=branch-1&startDate=2026-04-01&endDate=2026-04-24&status=open",
      ) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual([{ id: "cash-1" }])
    expect(listCashRecordsWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      search: "central",
      branchId: "branch-1",
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      status: "open",
      month: null,
    })
  })
})
