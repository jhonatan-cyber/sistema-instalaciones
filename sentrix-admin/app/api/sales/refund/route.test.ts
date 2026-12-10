import { beforeEach, describe, expect, it, vi } from "vitest"
import { SalesDomainError } from "@/modules/sales/domain/errors"

const registerSaleRefundWithPrismaMock = vi.fn()
const listSaleRefundsWithPrismaMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/sales/interface/api/register-sale-refund", () => ({
  registerSaleRefundWithPrisma: registerSaleRefundWithPrismaMock,
}))

vi.mock("@/modules/sales/interface/api/list-sale-refunds", () => ({
  listSaleRefundsWithPrisma: listSaleRefundsWithPrismaMock,
}))

function createPostRequest(body: unknown) {
  return new Request("http://localhost/api/sales/refund", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  })
}

describe("/api/sales/refund", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("registers a refund through the adapter", async () => {
    registerSaleRefundWithPrismaMock.mockResolvedValueOnce({ success: true })

    const { POST } = await import("./route")
    const body = { saleId: "sale-1", amount: 10 }
    const response = await POST(createPostRequest(body) as any)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ success: true })
    expect(registerSaleRefundWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      body,
    )
  })

  it("maps refund domain errors", async () => {
    registerSaleRefundWithPrismaMock.mockRejectedValueOnce(
      new SalesDomainError("saleId y amount son requeridos"),
    )

    const { POST } = await import("./route")
    const response = await POST(createPostRequest({}) as any)

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: "saleId y amount son requeridos",
    })
  })

  it("lists refunds through the adapter", async () => {
    listSaleRefundsWithPrismaMock.mockResolvedValueOnce([{ id: "refund-1" }])

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/sales/refund?saleId=sale-1") as any,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual([{ id: "refund-1" }])
    expect(listSaleRefundsWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      saleId: "sale-1",
      cashRecordId: null,
    })
  })
})
