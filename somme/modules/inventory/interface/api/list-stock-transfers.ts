import type { ListStockTransfersFilters } from "../../application/ports/stock-transfer-query-repository"
import { ListStockTransfersUseCase } from "../../application/use-cases/list-stock-transfers"
import { PrismaStockTransferQueryRepository } from "../../infrastructure/prisma/prisma-stock-transfer-query-repository"

type InventoryTx = ConstructorParameters<typeof PrismaStockTransferQueryRepository>[0]

export async function listStockTransfersWithPrisma(
  tx: InventoryTx,
  filters: ListStockTransfersFilters,
) {
  const repository = new PrismaStockTransferQueryRepository(tx)
  const useCase = new ListStockTransfersUseCase(repository)

  return useCase.execute(filters)
}
