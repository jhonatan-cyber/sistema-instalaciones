import type { Prisma, PrismaClient } from "@prisma/client"
import type {
  CreateCompletedTransferRecordInput,
  StockTransferRepository,
} from "../../application/ports/stock-transfer-repository"
import type {
  ListStockTransfersFilters,
  StockTransferQueryRepository,
} from "../../application/ports/stock-transfer-query-repository"

export type InventoryTx = Prisma.TransactionClient | PrismaClient

/**
 * Prisma repository for Stock Transfers.
 * Thin adapter that delegates to Prisma operations.
 */
export class PrismaStockTransferRepository implements StockTransferRepository {
  constructor(private readonly tx: InventoryTx) {}

  async createCompletedTransferRecord(input: CreateCompletedTransferRecordInput) {
    return this.tx.stockTransfer.create({
      data: {
        fromBranchId: input.fromBranchId,
        toBranchId: input.toBranchId,
        userId: input.userId,
        status: "completed",
        notes: input.notes,
        items: {
          create: input.items.map((item) => ({
            quantity: item.quantity,
            productCatalogId: item.catalogProductId,
          })),
        },
      },
      include: {
        items: true,
        fromBranch: true,
        toBranch: true,
      },
    })
  }

  async findBranchProduct(catalogProductId: string, branchId: string) {
    return this.tx.product.findFirst({
      where: {
        catalogProductId,
        branchId,
      },
      select: {
        id: true,
        name: true,
        stock: true,
      },
    })
  }

  async ensureBranchProductFromCatalog({
    catalogProductId,
    branchId,
    preferredProductId,
  }: {
    catalogProductId: string
    branchId: string
    preferredProductId?: string | null
  }) {
    // Reuse existing logic pattern
    if (preferredProductId) {
      const preferred = await this.tx.product.findFirst({
        where: {
          id: preferredProductId,
          branchId,
          catalogProductId,
        },
        select: {
          id: true,
          name: true,
          stock: true,
        },
      })

      if (preferred) {
        return preferred
      }
    }

    const existing = await this.findBranchProduct(catalogProductId, branchId)

    if (existing) {
      return existing
    }

    const catalogItem = await this.tx.productCatalog.findUnique({
      where: { id: catalogProductId },
    })

    if (!catalogItem) {
      throw new Error(`Producto no encontrado en el catalogo: ${catalogProductId}`)
    }

    return this.tx.product.create({
      data: {
        name: catalogItem.name,
        code: catalogItem.code || `PROD-${Math.random().toString(36).slice(2, 11).toUpperCase()}`,
        description: catalogItem.description,
        purchasePrice: catalogItem.purchasePrice || 0,
        salePrice: catalogItem.salePrice || 0,
        stock: 0,
        categoryId: catalogItem.categoryId,
        supplierId: catalogItem.supplierId,
        branchId,
        catalogProductId: catalogItem.id,
        active: true,
        brandId: catalogItem.brandId,
        brandText: catalogItem.brandText,
        model: catalogItem.model,
        photo: catalogItem.photo,
        photos: catalogItem.photos,
        minimumStock: catalogItem.minimumStock,
        unit: catalogItem.unit,
      },
      select: {
        id: true,
        name: true,
        stock: true,
      },
    })
  }

  async decrementProductStock(productId: string, quantity: number) {
    await this.tx.product.update({
      where: { id: productId },
      data: {
        stock: {
          decrement: quantity,
        },
      },
    })
  }

  async incrementProductStock(productId: string, quantity: number) {
    await this.tx.product.update({
      where: { id: productId },
      data: {
        stock: {
          increment: quantity,
        },
      },
    })
  }
}

/**
 * Query repository for reading stock transfers.
 */
export class PrismaStockTransferQueryRepository implements StockTransferQueryRepository {
  constructor(private readonly tx: InventoryTx) {}

  async list(filters: ListStockTransfersFilters) {
    const where: Prisma.StockTransferWhereInput = {}
    if (filters.fromBranchId) where.fromBranchId = filters.fromBranchId
    if (filters.toBranchId) where.toBranchId = filters.toBranchId

    const transfers = await this.tx.stockTransfer.findMany({
      where,
      select: {
        id: true,
        fromBranchId: true,
        toBranchId: true,
        status: true,
        notes: true,
        userId: true,
        createdAt: true,
        fromBranch: {
          select: {
            name: true,
          },
        },
        toBranch: {
          select: {
            name: true,
          },
        },
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        items: {
          select: {
            id: true,
            productCatalogId: true,
            quantity: true,
            productCatalog: {
              select: {
                name: true,
                code: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return transfers.map((transfer) => ({
      ...transfer,
      items: transfer.items.map((item) => ({
        id: item.id,
        productCatalogId: item.productCatalogId,
        quantity: item.quantity,
        product: {
          name: item.productCatalog.name,
          code: item.productCatalog.code ?? "",
        },
      })),
    }))
  }
}
