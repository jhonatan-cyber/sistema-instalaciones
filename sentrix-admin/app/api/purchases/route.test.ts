import { beforeEach, describe, expect, it, vi } from "vitest"
import { PurchaseDomainError } from "@/modules/purchases/domain/errors"

const listPurchasesWithPrismaMock = vi.fn()
const createPurchaseWithPrismaMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({
    userId: "user-1",
    userRole: "admin",
  })),
  isPermissionError: vi.fn(() => false),
}));

vi.mock("@/modules/purchases/interface/api/list-purchases", () => ({
  listPurchasesWithPrisma: listPurchasesWithPrismaMock,
}))

vi.mock("@/modules/purchases/interface/api/create-purchase", () => ({
  createPurchaseWithPrisma: createPurchaseWithPrismaMock,
}))

function createPostRequest(body: unknown) {
  return new Request("http://localhost/api/purchases", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  })
}

describe("/api/purchases", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("lists purchases through the adapter", async () => {
    listPurchasesWithPrismaMock.mockResolvedValueOnce([{ id: "purchase-1" }])

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/purchases?search=acme&status=pendiente&dateFilter=month&branchId=branch-1",
      ) as any,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual([{ id: "purchase-1" }])
    expect(listPurchasesWithPrismaMock).toHaveBeenCalledWith({}, {
      search: "acme",
      status: "pendiente",
      date: null,
      dateFilter: "month",
      dateFrom: null,
      dateTo: null,
      branchId: "branch-1",
    })
  })

  it("creates a purchase through the adapter", async () => {
    createPurchaseWithPrismaMock.mockResolvedValueOnce({ id: "purchase-1" })

    const { POST } = await import("./route")
    const body = {
      supplierId: "supplier-1",
      buyerUserId: "buyer-1",
      branchId: "branch-1",
      items: [{ productId: "product-1", quantity: 1, price: 10, subtotal: 10 }],
      total: 10,
      subtotal: 10,
      tax: 0,
      paymentMethod: "efectivo",
      date: "2026-04-24",
    }
    const response = await POST(createPostRequest(body) as any)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ id: "purchase-1" })
    expect(createPurchaseWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        ...body,
        buyerUserId: "user-1",
      }),
    )
  })

  it("maps purchase domain errors", async () => {
    createPurchaseWithPrismaMock.mockRejectedValueOnce(
      new PurchaseDomainError("Datos inválidos", 400, {
        supplierId: ["Required"],
      }),
    );

    const { POST } = await import("./route")
    const response = await POST(
      createPostRequest({ branchId: "branch-1" }) as any,
    );

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: "Datos inválidos",
      details: { supplierId: ["Required"] },
    })
  });
});
