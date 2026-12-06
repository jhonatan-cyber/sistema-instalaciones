import { beforeEach, describe, expect, it, vi } from "vitest"

const transactionMock = vi.fn()
const triggerInventoryUpdateMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: transactionMock,
  },
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/products-catalog/infrastructure/realtime/PusherInventoryPublisher", () => ({
  triggerInventoryUpdate: triggerInventoryUpdateMock,
}))

function createPostRequest(body: unknown) {
  const request = new Request("http://localhost/api/stock-transfers", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  }) as Request & { user?: { id: string } }

  request.user = { id: "user-1" }

  return request
}

describe("POST /api/stock-transfers", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("creates a completed stock transfer", async () => {
    const tx = {
      stockTransfer: {
        create: vi.fn(async () => ({
          id: "transfer-1",
          fromBranchId: "branch-a",
          toBranchId: "branch-b",
        })),
      },
      product: {
        findFirst: vi
          .fn()
          .mockResolvedValueOnce({
            id: "product-origin",
            name: "Camera",
            stock: 5,
          })
          .mockResolvedValueOnce({
            id: "product-destination",
            name: "Camera",
            stock: 0,
          }),
        update: vi.fn(async () => undefined),
      },
      productCatalog: {
        findUnique: vi.fn(),
      },
    }

    transactionMock.mockImplementationOnce(async (callback) => callback(tx))

    const { POST } = await import("./route")
    const response = await POST(createPostRequest({
      fromBranchId: "branch-a",
      toBranchId: "branch-b",
      notes: "Traslado operativo",
      items: [{ catalogProductId: "catalog-1", quantity: 2 }],
    }) as any)

    expect(response.status).toBe(201)
    await expect(response.json()).resolves.toMatchObject({
      id: "transfer-1",
      fromBranchId: "branch-a",
      toBranchId: "branch-b",
    })
    expect(tx.product.update).toHaveBeenCalledTimes(2)
    expect(triggerInventoryUpdateMock).toHaveBeenCalledWith({
      type: "update",
      message: "Transferencia de stock completada desde branch-a hacia branch-b",
    })
  })

  it("rejects incomplete data before opening a transaction", async () => {
    const { POST } = await import("./route")
    const response = await POST(createPostRequest({
      fromBranchId: "branch-a",
      toBranchId: "",
      items: [],
    }) as any)

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ error: "Datos incompletos" })
    expect(transactionMock).not.toHaveBeenCalled()
  })

  it("returns 400 for insufficient stock", async () => {
    const tx = {
      stockTransfer: {
        create: vi.fn(async () => ({
          id: "transfer-1",
          fromBranchId: "branch-a",
          toBranchId: "branch-b",
        })),
      },
      product: {
        findFirst: vi.fn(async () => ({
          id: "product-origin",
          name: "Camera",
          stock: 1,
        })),
        update: vi.fn(async () => undefined),
      },
      productCatalog: {
        findUnique: vi.fn(),
      },
    }

    transactionMock.mockImplementationOnce(async (callback) => callback(tx))

    const { POST } = await import("./route")
    const response = await POST(createPostRequest({
      fromBranchId: "branch-a",
      toBranchId: "branch-b",
      items: [{ catalogProductId: "catalog-1", quantity: 3 }],
    }) as any)

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: "Stock insuficiente en sucursal de origen para: Camera",
    })
    expect(tx.product.update).not.toHaveBeenCalled()
    expect(triggerInventoryUpdateMock).not.toHaveBeenCalled()
  })
})
