import { beforeEach, describe, expect, it, vi } from "vitest";
import { CashDomainError } from "@/modules/cash/domain/errors";
import { SalesDomainError } from "@/modules/sales/domain/errors";

const createSaleWithPrismaMock = vi.fn();
const listSalesWithPrismaMock = vi.fn();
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

vi.mock("@/modules/sales/interface/api/create-sale", () => ({
  createSaleWithPrisma: createSaleWithPrismaMock,
}));

vi.mock("@/modules/sales/interface/api/list-sales", () => ({
  listSalesWithPrisma: listSalesWithPrismaMock,
}));

function createRequest(body: unknown) {
  return new Request("http://localhost/api/sales", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("/api/sales", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    branchMocks.user.mockResolvedValue({
      branchId: null,
      role: { name: "admin" },
    });
  });

  it("lists sales through the use case adapter with supported filters", async () => {
    listSalesWithPrismaMock.mockResolvedValueOnce([
      {
        id: "sale-1",
        total: 100,
      },
    ]);

    const { GET } = await import("./route");
    const request = new Request(
      "http://localhost/api/sales?search=juan&status=completada&paymentMethod=qr&dateFilter=custom&startDate=2026-04-01&endDate=2026-04-24&branchId=branch-1&installerId=installer-1&date=2026-04-24",
    );
    const response = await GET(request as any);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([
      {
        id: "sale-1",
        total: 100,
      },
    ]);
    expect(listSalesWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      search: "juan",
      status: "completada",
      paymentMethod: "qr",
      dateFilter: "custom",
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      installerId: "installer-1",
      branchId: "branch-1",
      date: "2026-04-24",
    });
  });

  it("limits requested sales to the caller's persisted branch", async () => {
    branchMocks.user.mockResolvedValueOnce({
      branchId: "branch-1",
      role: { name: "vendedor" },
    });
    branchMocks.requirePermission.mockResolvedValueOnce({
      userId: "staff-1",
      userRole: "vendedor",
    });
    listSalesWithPrismaMock.mockResolvedValueOnce([]);

    const { GET } = await import("./route");
    const response = await GET(
      new Request("http://localhost/api/sales?branchId=branch-2") as any,
    );

    expect(response.status).toBe(200);
    expect(listSalesWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ branchId: "branch-1" }),
    );
  });

  it("creates a sale through the use case adapter", async () => {
    createSaleWithPrismaMock.mockResolvedValueOnce({
      id: "sale-1",
      total: 100,
    });

    const { POST } = await import("./route");
    const body = {
      date: "2026-04-24",
      branchId: "branch-1",
      clientId: "client-1",
      sellerUserId: "seller-1",
      items: [{ productId: "product-1", quantity: 1, price: 100 }],
      total: 100,
    };
    const response = await POST(createRequest(body) as any);

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({
      id: "sale-1",
      total: 100,
    });
    expect(createSaleWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      ...body,
      sellerUserId: "user-1",
    });
  });

  it("rejects creating a sale in another branch before calling the adapter", async () => {
    branchMocks.user.mockResolvedValueOnce({
      branchId: "branch-1",
      role: { name: "vendedor" },
    });
    branchMocks.requirePermission.mockResolvedValueOnce({
      userId: "staff-1",
      userRole: "vendedor",
    });

    const { POST } = await import("./route");
    const response = await POST(createRequest({ branchId: "branch-2" }) as any);

    expect(response.status).toBe(403);
    expect(createSaleWithPrismaMock).not.toHaveBeenCalled();
  });

  it("returns 400 for sales domain errors", async () => {
    createSaleWithPrismaMock.mockRejectedValueOnce(
      new SalesDomainError("La venta debe tener al menos un producto."),
    );

    const { POST } = await import("./route");
    const response = await POST(createRequest({ branchId: "branch-1" }) as any);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "La venta debe tener al menos un producto.",
    });
  });

  it("returns 400 for cash domain errors", async () => {
    createSaleWithPrismaMock.mockRejectedValueOnce(
      new CashDomainError(
        "No se puede realizar la venta. No hay una caja abierta para esta sucursal.",
      ),
    );

    const { POST } = await import("./route");
    const response = await POST(createRequest({ branchId: "branch-1" }) as any);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error:
        "No se puede realizar la venta. No hay una caja abierta para esta sucursal.",
    });
  });
});
