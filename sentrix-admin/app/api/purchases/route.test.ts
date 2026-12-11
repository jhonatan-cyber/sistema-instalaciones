import { beforeEach, describe, expect, it, vi } from "vitest";
import { PurchaseDomainError } from "@/modules/purchases/domain/errors";

const listPurchasesWithPrismaMock = vi.fn();
const createPurchaseWithPrismaMock = vi.fn();
const branchMocks = vi.hoisted(() => ({
  user: vi.fn(),
  requirePermission: vi.fn(async () => ({
    userId: "user-1",
    userRole: "admin",
  })),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: branchMocks.user,
    },
  },
}));

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: branchMocks.requirePermission,
  isPermissionError: vi.fn(() => false),
}));

vi.mock("@/modules/purchases/interface/api/list-purchases", () => ({
  listPurchasesWithPrisma: listPurchasesWithPrismaMock,
}));

vi.mock("@/modules/purchases/interface/api/create-purchase", () => ({
  createPurchaseWithPrisma: createPurchaseWithPrismaMock,
}));

function createPostRequest(body: unknown) {
  return new Request("http://localhost/api/purchases", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("/api/purchases", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    branchMocks.user.mockResolvedValue({
      branchId: null,
      role: { name: "admin" },
    });
  });

  it("lists purchases through the adapter", async () => {
    listPurchasesWithPrismaMock.mockResolvedValueOnce([{ id: "purchase-1" }]);

    const { GET } = await import("./route");
    const response = await GET(
      new Request(
        "http://localhost/api/purchases?search=acme&status=pendiente&dateFilter=month&branchId=branch-1",
      ) as any,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([{ id: "purchase-1" }]);
    expect(listPurchasesWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({
        user: expect.objectContaining({ findUnique: expect.any(Function) }),
      }),
      {
        search: "acme",
        status: "pendiente",
        date: null,
        dateFilter: "month",
        dateFrom: null,
        dateTo: null,
        branchId: "branch-1",
      },
    );
  });

  it("limits requested purchases to the caller's persisted branch", async () => {
    branchMocks.user.mockResolvedValueOnce({
      branchId: "branch-1",
      role: { name: "compras" },
    });
    branchMocks.requirePermission.mockResolvedValueOnce({
      userId: "staff-1",
      userRole: "compras",
    });
    listPurchasesWithPrismaMock.mockResolvedValueOnce([]);

    const { GET } = await import("./route");
    const response = await GET(
      new Request("http://localhost/api/purchases?branchId=branch-2") as any,
    );

    expect(response.status).toBe(200);
    expect(listPurchasesWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({
        user: expect.objectContaining({ findUnique: expect.any(Function) }),
      }),
      expect.objectContaining({ branchId: "branch-1" }),
    );
  });

  it("creates a purchase through the adapter", async () => {
    createPurchaseWithPrismaMock.mockResolvedValueOnce({ id: "purchase-1" });

    const { POST } = await import("./route");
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
    };
    const response = await POST(createPostRequest(body) as any);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ id: "purchase-1" });
    expect(createPurchaseWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        ...body,
        buyerUserId: "user-1",
      }),
    );
  });

  it("rejects creating a purchase in another branch before calling the adapter", async () => {
    branchMocks.user.mockResolvedValueOnce({
      branchId: "branch-1",
      role: { name: "compras" },
    });
    branchMocks.requirePermission.mockResolvedValueOnce({
      userId: "staff-1",
      userRole: "compras",
    });

    const { POST } = await import("./route");
    const response = await POST(
      createPostRequest({ branchId: "branch-2" }) as any,
    );

    expect(response.status).toBe(403);
    expect(createPurchaseWithPrismaMock).not.toHaveBeenCalled();
  });

  it("maps purchase domain errors", async () => {
    createPurchaseWithPrismaMock.mockRejectedValueOnce(
      new PurchaseDomainError("Datos inválidos", 400, {
        supplierId: ["Required"],
      }),
    );

    const { POST } = await import("./route");
    const response = await POST(
      createPostRequest({ branchId: "branch-1" }) as any,
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Datos inválidos",
      details: { supplierId: ["Required"] },
    });
  });
});
