import { beforeEach, describe, expect, it, vi } from "vitest"
import { CashDomainError } from "@/modules/cash/domain/errors"

const authMock = vi.fn()
const closeCashRecordWithPrismaMock = vi.fn()
const previewCashRecordClosureWithPrismaMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/modules/cash/interface/api/close-cash-record", () => ({
  closeCashRecordWithPrisma: closeCashRecordWithPrismaMock,
  previewCashRecordClosureWithPrisma: previewCashRecordClosureWithPrismaMock,
}))

function createPostRequest(body: unknown) {
  return new Request("http://localhost/api/cash-records/cash-1/close", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  })
}

describe("POST /api/cash-records/[id]/close", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("requires an authenticated user", async () => {
    authMock.mockResolvedValueOnce(null)

    const { POST } = await import("./route")
    const response = await POST(createPostRequest({}) as any, {
      params: Promise.resolve({ id: "cash-1" }),
    })

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: "No autorizado" })
  })

  it("closes a cash record through the use case adapter", async () => {
    authMock.mockResolvedValueOnce({
      user: { id: "user-1", email: "user@test.com" },
    })
    closeCashRecordWithPrismaMock.mockResolvedValueOnce({
      success: true,
    })

    const { POST } = await import("./route")
    const response = await POST(createPostRequest({
      finalCashCount: 100,
      notes: "Cierre ok",
      discrepancies: [],
    }) as any, {
      params: Promise.resolve({ id: "cash-1" }),
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ success: true })
    expect(closeCashRecordWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      cashRecordId: "cash-1",
      finalCashCount: 100,
      notes: "Cierre ok",
      discrepancies: [],
      closedByUserId: "user-1",
      closedByLabel: "user@test.com",
    })
  })

  it("maps cash domain errors to their status code", async () => {
    authMock.mockResolvedValueOnce({
      user: { id: "user-1", email: "user@test.com" },
    })
    closeCashRecordWithPrismaMock.mockRejectedValueOnce(
      new CashDomainError("Registro de caja no encontrado", 404),
    )

    const { POST } = await import("./route")
    const response = await POST(createPostRequest({
      finalCashCount: 100,
    }) as any, {
      params: Promise.resolve({ id: "cash-1" }),
    })

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({
      error: "Registro de caja no encontrado",
    })
  })
})

describe("GET /api/cash-records/[id]/close", () => {
  beforeEach(() => vi.clearAllMocks())

  it("obtiene la conciliacion calculada por el backend", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    previewCashRecordClosureWithPrismaMock.mockResolvedValueOnce({
      expectedCash: 5809,
      finalCashCount: 5809,
      cashDiscrepancy: 0,
    })

    const { GET } = await import("./route")
    const response = await GET(
      { nextUrl: new URL("http://localhost/api/cash-records/cash-1/close?finalCashCount=5809") } as any,
      { params: Promise.resolve({ id: "cash-1" }) },
    )

    expect(response.status).toBe(200)
    expect(previewCashRecordClosureWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      "cash-1",
      5809,
    )
  })
})
