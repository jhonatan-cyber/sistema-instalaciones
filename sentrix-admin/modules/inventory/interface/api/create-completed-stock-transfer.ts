import type { CreateCompletedTransferInput } from "../../domain/stock-transfer"
import { CreateCompletedStockTransferUseCase } from "../../application/use-cases/create-completed-stock-transfer"
import { PrismaStockTransferRepository } from "../../infrastructure/prisma/prisma-stock-transfer-repository"
import { StockMovementService } from "../../infrastructure/services/StockMovementService"

type InventoryTx = ConstructorParameters<typeof PrismaStockTransferRepository>[0]

export async function createCompletedStockTransferWithPrisma(
  tx: InventoryTx,
  input: CreateCompletedTransferInput,
) {
  const repository = new PrismaStockTransferRepository(tx)
  const stockService = new StockMovementService(tx)
  const useCase = new CreateCompletedStockTransferUseCase(repository, stockService)

  return useCase.execute(input)
}