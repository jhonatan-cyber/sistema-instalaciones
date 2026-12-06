import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  requirePermissionMock,
  requireResourceBranchAccessMock,
  listSaleRefundsWithPrismaMock,
  registerSaleRefundWithPrismaMock,
  loggerErrorMock,
} = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  requireResourceBranchAccessMock: vi.fn(),
  listSaleRefundsWithPrismaMock: vi.fn(),
  registerSaleRefundWithPrismaMock: vi.fn(),
  loggerErrorMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/server/branch-access", () => ({
  BranchAccessError: class BranchAccessError extends Error {
    constructor(message: string, public readonly statusCode: number) {
      super(message)
    }
  },
  requireResourceBranchAccess: requireResourceBranchAccessMock,
}))
vi.mock("@/lib/prisma", () => ({ prisma: { client: "test" } }))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("@/modules/sales/interface/api/list-sale-refunds", () => ({
  listSaleRefundsWithPrisma: listSaleRefundsWithPrismaMock,
}))
vi.mock("@/modules/sales/interface/api/register-sale-refund", () => ({
  registerSaleRefundWithPrisma: registerSaleRefundWithPrismaMock,
}))

describe("/api/mobile/v1/sales/[id]/refunds", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "owner" })
    requireResourceBranchAccessMock.mockResolvedValue(undefined)
    listSaleRefundsWithPrismaMock.mockResolvedValue([
      { metadata: { refunds: [{ id: "refund-1", saleId: "sale-1", amount: 25 }, { id: "refund-2", saleId: "sale-2", amount: 5 }] } },
      { metadata: { refunds: [{ id: "refund-3", saleId: "sale-1", amount: 10 }] } },
    ])
    registerSaleRefundWithPrismaMock.mockResolvedValue({ id: "refund-1", saleId: "sale-1" })
  })

  it("returns only refunds for the authorized sale", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/sales/sale-1/refunds") as NextRequest,
      { params: Promise.resolve({ id: "sale-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual([
      { id: "refund-1", saleId: "sale-1", amount: 25 },
      { id: "refund-3", saleId: "sale-1", amount: 10 },
    ])
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.anything(), "sales", "view")
    expect(requireResourceBranchAccessMock).toHaveBeenCalledWith(
      { userId: "user-1", userRole: "owner" },
      "sale",
      "sale-1",
    )
  })

  it("binds refunds to the authorized sale in the path", async () => {
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/sales/sale-1/refunds", {
        method: "POST",
        body: JSON.stringify({
          saleId: "sale-other",
          amount: 25,
          reason: "Producto defectuoso",
          items: [{ productId: "product-1", quantity: 1 }],
          idempotencyKey: "refund-key-1",
        }),
      }) as NextRequest,
      { params: Promise.resolve({ id: "sale-1" }) },
    )

    expect(response.status).toBe(200)
    expect(registerSaleRefundWithPrismaMock).toHaveBeenCalledWith(
      { client: "test" },
      expect.objectContaining({
        saleId: "sale-1",
        amount: 25,
        reason: "Producto defectuoso",
        idempotencyKey: "refund-key-1",
      }),
    )
    expect(requireResourceBranchAccessMock).toHaveBeenCalledWith(
      { userId: "user-1", userRole: "owner" },
      "sale",
      "sale-1",
    )
  })
})