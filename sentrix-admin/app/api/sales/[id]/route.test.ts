import { beforeEach, describe, expect, it, vi } from "vitest";
import { SalesDomainError } from "@/modules/sales/domain/errors";

const getSaleWithPrismaMock = vi.fn();
const updateSaleWithPrismaMock = vi.fn();
const deleteSaleWithPrismaMock = vi.fn();
const fullUpdateSaleWithPrismaMock = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: async () => ({ branchId: null, role: { name: "admin" } }),
    },
  },
}));

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({
    userId: "user-1",
    userRole: "admin",
  })),
  isPermissionError: vi.fn(() => false),
}));

vi.mock("@/modules/sales/interface/api/get-sale", () => ({
  getSaleWithPrisma: getSaleWithPrismaMock,
}));

vi.mock("@/modules/sales/interface/api/update-sale", () => ({
  updateSaleWithPrisma: updateSaleWithPrismaMock,
}));

vi.mock("@/modules/sales/interface/api/delete-sale", () => ({
  deleteSaleWithPrisma: deleteSaleWithPrismaMock,
}));
vi.mock("@/modules/sales/interface/api/full-update-sale", () => ({
  fullUpdateSaleWithPrisma: fullUpdateSaleWithPrismaMock,
}));

function createPatchRequest(body: unknown) {
  return new Request("http://localhost/api/sales/sale-1", {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("/api/sales/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("gets a sale through the use case adapter", async () => {
    getSaleWithPrismaMock.mockResolvedValueOnce({ id: "sale-1" });

    const { GET } = await import("./route");
    const response = await GET(
      new Request("http://localhost/api/sales/sale-1") as any,
      {
        params: Promise.resolve({ id: "sale-1" }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ id: "sale-1" });
    expect(getSaleWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      "sale-1",
    );
  });

  it("maps get domain errors", async () => {
    getSaleWithPrismaMock.mockRejectedValueOnce(
      new SalesDomainError("Venta no encontrada", 404),
    );

    const { GET } = await import("./route");
    const response = await GET(
      new Request("http://localhost/api/sales/sale-1") as any,
      {
        params: Promise.resolve({ id: "sale-1" }),
      },
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Venta no encontrada",
    });
  });

  it("updates a sale through the use case adapter", async () => {
    updateSaleWithPrismaMock.mockResolvedValueOnce({
      id: "sale-1",
      status: "cancelada",
    });

    const { PATCH } = await import("./route");
    const body = { status: "cancelada" };
    const response = await PATCH(createPatchRequest(body) as any, {
      params: Promise.resolve({ id: "sale-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      id: "sale-1",
      status: "cancelada",
    });
    expect(updateSaleWithPrismaMock).toHaveBeenCalledWith(expect.anything(), {
      id: "sale-1",
      ...body,
      cancelReason: null,
      cancelledByUserId: "user-1",
    });
  });

  it("maps patch domain errors", async () => {
    updateSaleWithPrismaMock.mockRejectedValueOnce(
      new SalesDomainError("No hay campos para actualizar"),
    );

    const { PATCH } = await import("./route");
    const response = await PATCH(createPatchRequest({}) as any, {
      params: Promise.resolve({ id: "sale-1" }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "No hay campos para actualizar",
    });
  });

  it("does not allow the body to change the sale selected in the URL", async () => {
    updateSaleWithPrismaMock.mockResolvedValue({ id: "sale-1" });
    fullUpdateSaleWithPrismaMock.mockResolvedValue({ id: "sale-1" });
    const { PATCH, PUT } = await import("./route");
    const context = { params: Promise.resolve({ id: "sale-1" }) };
    await PATCH(
      createPatchRequest({
        id: "other-sale",
        status: "cancelada",
      }) as Parameters<typeof PATCH>[0],
      context,
    );
    expect(updateSaleWithPrismaMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ id: "sale-1" }),
    );
    await PUT(
      new Request("http://localhost/api/sales/sale-1", {
        method: "PUT",
        body: JSON.stringify({ id: "other-sale", branchId: "branch-1" }),
      }) as Parameters<typeof PUT>[0],
      context,
    );
    expect(fullUpdateSaleWithPrismaMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ id: "sale-1" }),
    );
  });

  it("deletes a sale through the use case adapter", async () => {
    deleteSaleWithPrismaMock.mockResolvedValueOnce({
      message: "Venta eliminada correctamente",
    });

    const { DELETE } = await import("./route");
    const response = await DELETE(
      new Request("http://localhost/api/sales/sale-1", {
        method: "DELETE",
      }) as any,
      {
        params: Promise.resolve({ id: "sale-1" }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      message: "Venta eliminada correctamente",
    });
    expect(deleteSaleWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      "sale-1",
    );
  });
});
