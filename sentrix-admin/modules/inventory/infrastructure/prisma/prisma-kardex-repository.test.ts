import type { PrismaClient } from "@prisma/client"
import { describe, expect, it, vi } from "vitest"
import { PrismaKardexRepository } from "./prisma-kardex-repository"

function createPrismaMock() {
  const emptyModel = () => ({
    findMany: vi.fn().mockResolvedValue([]),
    count: vi.fn().mockResolvedValue(0),
    aggregate: vi.fn().mockResolvedValue({ _sum: { quantity: null } }),
  })

  return {
    stockEntry: emptyModel(),
    stockTransferItem: emptyModel(),
    saleItem: emptyModel(),
    withdrawal: emptyModel(),
  }
}

describe("PrismaKardexRepository", () => {
  it("combines branch and date constraints for transfers and bounds every source", async () => {
    const prisma = createPrismaMock()
    const repository = new PrismaKardexRepository(prisma as unknown as PrismaClient)

    await repository.getMovements({
      branchId: "branch-1",
      startDate: "2026-01-01",
      endDate: "2026-01-31",
      page: 2,
      limit: 30,
    })

    expect(prisma.stockTransferItem.findMany).toHaveBeenCalledWith(expect.objectContaining({
      take: 60,
      where: expect.objectContaining({
        transfer: expect.objectContaining({
          AND: expect.arrayContaining([
            {
              OR: [
                { fromBranchId: "branch-1" },
                { toBranchId: "branch-1" },
              ],
            },
            {
              createdAt: expect.objectContaining({
                gte: new Date("2026-01-01"),
                lte: expect.any(Date),
              }),
            },
          ]),
        }),
      }),
    }))
    expect(prisma.stockEntry.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 60 }))
    expect(prisma.saleItem.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 60 }))
    expect(prisma.withdrawal.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 60 }))
  })

  it("does not duplicate transfer stock entries", async () => {
    const prisma = createPrismaMock()
    const repository = new PrismaKardexRepository(prisma as unknown as PrismaClient)

    await repository.getMovements({ source: "transferencia" })

    expect(prisma.stockEntry.findMany).not.toHaveBeenCalled()
    expect(prisma.stockTransferItem.findMany).toHaveBeenCalledOnce()
  })

  it("matches grouped products across branches by local and catalog IDs", async () => {
    const prisma = createPrismaMock()
    const repository = new PrismaKardexRepository(prisma as unknown as PrismaClient)

    await repository.getMovements({
      productId: "product-1",
      productIds: ["product-1", "product-2"],
      productCatalogId: "catalog-1",
    })

    expect(prisma.stockEntry.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        AND: expect.arrayContaining([{
          OR: [
            { productId: { in: ["product-1", "product-2"] } },
            { productCatalogId: "catalog-1" },
          ],
        }]),
      }),
    }))
    expect(prisma.saleItem.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        AND: expect.arrayContaining([{
          OR: [
            { productId: { in: ["product-1", "product-2"] } },
            { productCatalogId: "catalog-1" },
          ],
        }]),
      }),
    }))
    expect(prisma.withdrawal.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        AND: expect.arrayContaining([{
          OR: [
            { productId: { in: ["product-1", "product-2"] } },
            { productCatalogId: "catalog-1" },
          ],
        }]),
      }),
    }))
    expect(prisma.stockTransferItem.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ productCatalogId: "catalog-1" }),
    }))
  })

  it("includes catalog-linked sales and withdrawals and returns the sale customer", async () => {
    const prisma = createPrismaMock()
    prisma.saleItem.findMany.mockResolvedValue([{
      id: "sale-item-1",
      saleId: "sale-1",
      productId: "legacy-product",
      quantity: 2,
      price: 18,
      productName: "Cable de corriente",
      sale: {
        date: new Date("2026-01-03T10:00:00Z"),
        branchId: "branch-1",
        sellerUserId: "user-1",
        seller: { firstName: "Ana", lastName: "Pérez" },
        clientName: null,
        client: { firstName: "Lucía", lastName: "Álvarez" },
        branch: { name: "Sucursal Norte" },
      },
      product: { id: "legacy-product", name: "Cable de corriente", code: "CBL-1" },
    }] as never)
    const repository = new PrismaKardexRepository(prisma as unknown as PrismaClient)

    const result = await repository.getMovements({
      productIds: ["product-1", "product-2"],
      productCatalogId: "catalog-1",
    })

    expect(prisma.saleItem.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        AND: expect.arrayContaining([{
          OR: [
            { productId: { in: ["product-1", "product-2"] } },
            { productCatalogId: "catalog-1" },
          ],
        }]),
      }),
      include: expect.objectContaining({
        sale: expect.objectContaining({
          include: expect.objectContaining({
            client: { select: { firstName: true, lastName: true } },
          }),
        }),
      }),
    }))
    expect(prisma.withdrawal.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        AND: expect.arrayContaining([{
          OR: [
            { productId: { in: ["product-1", "product-2"] } },
            { productCatalogId: "catalog-1" },
          ],
        }]),
      }),
    }))
    expect(result.movements[0]).toMatchObject({
      source: "venta",
      clientName: "Lucía Álvarez",
    })
  })

  it("shows both transfer locations when all branches are selected", async () => {
    const prisma = createPrismaMock()
    prisma.stockTransferItem.findMany.mockResolvedValue([{
      id: "transfer-item-1",
      quantity: 7,
      productCatalogId: "catalog-1",
      productCatalog: { name: "Cámara", code: "CAM-1" },
      transfer: {
        id: "transfer-1",
        createdAt: new Date("2026-01-02T10:00:00Z"),
        fromBranchId: "branch-1",
        toBranchId: "branch-2",
        fromBranch: { name: "Sucursal Norte" },
        toBranch: { name: "Almacén Central" },
        userId: "user-1",
        user: { firstName: "Ana", lastName: "Pérez" },
        notes: null,
      },
    }] as never)
    const repository = new PrismaKardexRepository(prisma as unknown as PrismaClient)

    const result = await repository.getMovements({ productId: "catalog-1" })

    expect(result.movements[0]).toMatchObject({
      branchId: null,
      branchName: "Sucursal Norte → Almacén Central",
      quantity: 7,
    })
  })

  it("includes supplemental product history in the sorted page and total", async () => {
    const repository = new PrismaKardexRepository(createPrismaMock() as unknown as PrismaClient)
    const registration = {
      id: "product-registration-product-1",
      date: new Date("2026-07-16T16:12:09.000Z"),
      productId: "product-1",
      productCatalogId: "catalog-1",
      productName: "Cable De Corriente",
      productCode: "CBL-1",
      branchId: null,
      branchName: null,
      type: "transferencia" as const,
      source: "transferencia" as const,
      quantity: 0,
      title: "Producto registrado en el sistema",
      stockBefore: null,
      stockAfter: null,
      unitPrice: null,
      referenceId: "product-1",
      referenceCode: null,
      userId: "user-1",
      userName: "Ana Pérez",
      notes: "Producto registrado: Cable De Corriente",
    }

    const firstPage = await repository.getMovements({ page: 1, limit: 1 }, [registration])
    const secondPage = await repository.getMovements({ page: 2, limit: 1 }, [registration])

    expect(firstPage).toEqual({ movements: [registration], total: 1 })
    expect(secondPage).toEqual({ movements: [], total: 1 })
  })

  it("calculates movement stats from unit quantities across all stock sources", async () => {
    const prisma = createPrismaMock()
    prisma.stockEntry.aggregate
      .mockResolvedValueOnce({ _sum: { quantity: 35 } })
      .mockResolvedValueOnce({ _sum: { quantity: -4 } })
    prisma.saleItem.aggregate.mockResolvedValueOnce({ _sum: { quantity: 3 } })
    prisma.withdrawal.aggregate.mockResolvedValueOnce({ _sum: { quantity: 2 } })
    prisma.stockTransferItem.aggregate
      .mockResolvedValueOnce({ _sum: { quantity: 6 } })
      .mockResolvedValueOnce({ _sum: { quantity: 12 } })
    const repository = new PrismaKardexRepository(prisma as unknown as PrismaClient)

    const stats = await repository.getMovementStats({
      productId: "product-1",
      productIds: ["product-1", "product-2"],
      productCatalogId: "catalog-1",
      branchId: "branch-1",
    })

    expect(stats).toEqual({ entries: 41, exits: 9, transfers: 12 })
    expect(prisma.stockEntry.aggregate).toHaveBeenNthCalledWith(1, expect.objectContaining({
      _sum: { quantity: true },
      where: expect.objectContaining({ branchId: "branch-1" }),
    }))
    expect(prisma.stockTransferItem.aggregate).toHaveBeenNthCalledWith(1, expect.objectContaining({
      _sum: { quantity: true },
      where: expect.objectContaining({
        productCatalogId: "catalog-1",
        transfer: expect.objectContaining({ AND: [{ toBranchId: "branch-1" }] }),
      }),
    }))
    expect(prisma.stockTransferItem.aggregate).toHaveBeenNthCalledWith(2, expect.objectContaining({
      _sum: { quantity: true },
      where: expect.objectContaining({
        productCatalogId: "catalog-1",
        transfer: expect.objectContaining({
          AND: [{ OR: [{ fromBranchId: "branch-1" }, { toBranchId: "branch-1" }] }],
        }),
      }),
    }))
  })

  it("includes manual adjustments in entries and exits according to quantity sign", async () => {
    const prisma = createPrismaMock()
    prisma.stockEntry.aggregate
      .mockResolvedValueOnce({ _sum: { quantity: 8 } })
      .mockResolvedValueOnce({ _sum: { quantity: -3 } })
    const repository = new PrismaKardexRepository(prisma as unknown as PrismaClient)

    const stats = await repository.getMovementStats({ productId: "product-1" })

    expect(stats).toEqual({ entries: 8, exits: 3, transfers: 0 })
    expect(prisma.stockEntry.aggregate).toHaveBeenNthCalledWith(1, expect.objectContaining({
      where: expect.objectContaining({ quantity: { gt: 0 }, reason: { notIn: ["transferencia"] } }),
    }))
    expect(prisma.stockEntry.aggregate).toHaveBeenNthCalledWith(2, expect.objectContaining({
      where: expect.objectContaining({ quantity: { lt: 0 }, reason: { notIn: ["transferencia"] } }),
    }))
  })

  it("counts received transfers as entries when all branches are selected", async () => {
    const prisma = createPrismaMock()
    prisma.stockEntry.aggregate.mockResolvedValueOnce({ _sum: { quantity: 35 } })
    prisma.stockTransferItem.aggregate
      .mockResolvedValueOnce({ _sum: { quantity: 12 } })
      .mockResolvedValueOnce({ _sum: { quantity: 12 } })
    const repository = new PrismaKardexRepository(prisma as unknown as PrismaClient)

    const stats = await repository.getMovementStats({
      productId: "product-1",
      productCatalogId: "catalog-1",
    })

    expect(stats).toEqual({ entries: 47, exits: 0, transfers: 12 })
    expect(prisma.stockTransferItem.aggregate).toHaveBeenNthCalledWith(1, expect.objectContaining({
      where: expect.objectContaining({
        productCatalogId: "catalog-1",
        transfer: expect.objectContaining({ AND: [{ toBranchId: { not: null } }] }),
      }),
    }))
  })
})
