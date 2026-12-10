import { beforeEach, describe, expect, it, vi } from "vitest"

const quotationFindManyMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {
    quotation: {
      findMany: quotationFindManyMock,
    },
    client: {
      findUnique: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
    product: {
      findMany: vi.fn(),
    },
  },
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/lib/products/transaction-presenters", () => ({
  resolveTransactionProduct: vi.fn(() => null),
  resolveTransactionProductName: vi.fn(() => "Producto 1"),
}))

describe("/api/quotations", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("lists quotations with search, status and dateFilter", async () => {
    quotationFindManyMock.mockResolvedValueOnce([
      {
        id: "quotation-1",
        date: new Date("2026-04-24T10:00:00.000Z"),
        clientId: "client-1",
        clientName: "Cliente Manual",
        clientPhone: "7777777",
        sellerUserId: "seller-1",
        seller: { firstName: "Ana", lastName: "Perez" },
        items: [],
        subtotal: 100,
        tax: 0,
        discount: 0,
        installationCost: 0,
        iva: 0,
        installationDetail: null,
        notes: null,
        total: 100,
        validUntil: new Date("2026-04-30T10:00:00.000Z"),
        status: "activa",
        convertedToSaleId: null,
        createdAt: new Date("2026-04-24T10:00:00.000Z"),
        client: null,
      },
    ])

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/quotations?search=cliente&status=activa&dateFilter=month",
      ) as any,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual([
      expect.objectContaining({
        id: "quotation-1",
        status: "activa",
      }),
    ])
    expect(quotationFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: "activa",
          date: expect.objectContaining({
            gte: expect.any(Date),
          }),
          OR: expect.any(Array),
        }),
      }),
    )
  })
})
