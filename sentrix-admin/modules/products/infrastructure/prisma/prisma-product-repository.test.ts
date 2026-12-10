import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => {
  const emptyQuery = () => ({ findMany: vi.fn().mockResolvedValue([]) });

  return {
    prismaMock: {
      product: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
      },
      stockEntry: emptyQuery(),
      withdrawal: emptyQuery(),
      stockTransferItem: emptyQuery(),
      purchaseItem: emptyQuery(),
      saleItem: emptyQuery(),
      vehicleMovement: emptyQuery(),
      activityLog: emptyQuery(),
    },
  };
});

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { PrismaProductQueryRepository } from "./prisma-product-repository";

describe("PrismaProductQueryRepository.getHistory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.product.findUnique.mockResolvedValue({
      id: "product-1",
      catalogProductId: "catalog-1",
      createdAt: new Date("2026-01-01T00:00:00Z"),
      createdByUser: null,
    });
    prismaMock.product.findMany.mockResolvedValue([{ id: "product-1" }]);
    prismaMock.saleItem.findMany.mockResolvedValue([
      {
        id: "sale-item-1",
        sale: {
          id: "sale-1",
          date: new Date("2026-12-03T14:30:00Z"),
          clientName: null,
          paymentMethod: "efectivo",
          status: "completada",
          branch: { name: "Sucursal Norte" },
          seller: { firstName: "Ana", lastName: "Vega" },
        },
        quantity: 1,
      },
    ] as never);
  });

  it("filters sale items with missing parent sales before including the sale", async () => {
    const repository = new PrismaProductQueryRepository();

    const history = await repository.getHistory("product-1");

    expect(prismaMock.saleItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([{ sale: { id: { not: "" } } }]),
        }),
      }),
    );
    expect(history).toContainEqual(
      expect.objectContaining({
        sourceType: "sale",
        quantity: 1,
        referenceId: "sale-1",
      }),
    );
  });
});
