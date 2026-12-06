import type { Prisma, PrismaClient } from "@prisma/client"
import type {
  CreateCompletedTransferRecordInput,
  StockTransferRepository,
} from "../../application/ports/stock-transfer-repository"
import { InventoryDomainError } from "../../domain/errors"

type InventoryTx = Prisma.TransactionClient | PrismaClient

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
      throw new InventoryDomainError(`Producto no encontrado en el catalogo: ${catalogProductId}`)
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
