import { beforeEach, describe, expect, it, vi } from "vitest"

const findUserMock = vi.fn()
const countSalesMock = vi.fn()
const aggregateSalesMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: findUserMock },
    sale: { count: countSalesMock, aggregate: aggregateSalesMock },
  },
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

describe("/api/sales/stats", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    findUserMock.mockResolvedValue({
      branchId: "branch-1",
      role: { name: "vendedor" },
    })
    countSalesMock.mockResolvedValue(1)
    aggregateSalesMock.mockResolvedValue({ _sum: { total: 100 } })
  })

  it("combines search with direct and mixed payment-method matches", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/sales/stats?paymentMethod=qr&search=juan") as never,
    )

    expect(response.status).toBe(200)
    expect(countSalesMock).toHaveBeenCalledWith({
      where: expect.objectContaining({
        branchId: "branch-1",
        AND: [
          {
            OR: expect.arrayContaining([
              { paymentMethod: "qr" },
              expect.objectContaining({ paymentMethod: "mixto" }),
            ]),
          },
          {
            OR: expect.arrayContaining([
              { clientName: { contains: "juan", mode: "insensitive" } },
            ]),
          },
        ],
      }),
    })
  })
})
