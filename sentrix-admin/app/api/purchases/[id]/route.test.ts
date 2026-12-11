import { beforeEach, describe, expect, it, vi } from "vitest";
import { PurchaseDomainError } from "@/modules/purchases/domain/errors";

const getPurchaseWithPrismaMock = vi.fn();
const updatePurchaseWithPrismaMock = vi.fn();
const deletePurchaseWithPrismaMock = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: async () => ({ branchId: null, role: { name: "admin" } }),
    },
  },
}));

vi.mock("@/modules/purchases/interface/api/get-purchase", () => ({
  getPurchaseWithPrisma: getPurchaseWithPrismaMock,
}));

vi.mock("@/modules/purchases/interface/api/update-purchase", () => ({
  updatePurchaseWithPrisma: updatePurchaseWithPrismaMock,
}));

vi.mock("@/modules/purchases/interface/api/delete-purchase", () => ({
  deletePurchaseWithPrisma: deletePurchaseWithPrismaMock,
}));

function createPutRequest(body: unknown) {
  return new Request("http://localhost/api/purchases/purchase-1", {
    method: "PUT",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("/api/purchases/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("gets a purchase through the adapter", async () => {
    getPurchaseWithPrismaMock.mockResolvedValueOnce({ id: "purchase-1" });

    const { GET } = await import("./route");
    const response = await GET(
      new Request("http://localhost/api/purchases/purchase-1") as any,
      {
        params: Promise.resolve({ id: "purchase-1" }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ id: "purchase-1" });
  });

  it("updates a purchase through the adapter", async () => {
    updatePurchaseWithPrismaMock.mockResolvedValueOnce({ id: "purchase-1" });

    const { PUT } = await import("./route");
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
    const response = await PUT(createPutRequest(body) as any, {
      params: Promise.resolve({ id: "purchase-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ id: "purchase-1" });
    expect(updatePurchaseWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      "purchase-1",
      body,
    );
  });

  it("deletes a purchase through the adapter", async () => {
    deletePurchaseWithPrismaMock.mockResolvedValueOnce({ success: true });

    const { DELETE } = await import("./route");
    const response = await DELETE(
      new Request("http://localhost/api/purchases/purchase-1", {
        method: "DELETE",
      }) as any,
      {
        params: Promise.resolve({ id: "purchase-1" }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
  });

  it("maps purchase domain errors", async () => {
    getPurchaseWithPrismaMock.mockRejectedValueOnce(
      new PurchaseDomainError("Compra no encontrada", 404),
    );

    const { GET } = await import("./route");
    const response = await GET(
      new Request("http://localhost/api/purchases/purchase-1") as any,
      {
        params: Promise.resolve({ id: "purchase-1" }),
      },
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Compra no encontrada",
    });
  });
});

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi
    .fn()
    .mockResolvedValue({ userId: "test-admin", userRole: "admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
