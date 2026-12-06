import type { Prisma, PrismaClient } from "@prisma/client"
import type {
  ListStockTransfersFilters,
  StockTransferQueryRepository,
} from "../../application/ports/stock-transfer-query-repository"

type InventoryTx = Prisma.TransactionClient | PrismaClient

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
