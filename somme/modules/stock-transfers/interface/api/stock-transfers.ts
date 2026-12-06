import type { ListStockTransfersFilters } from "../../application/ports/stock-transfer-query-repository"
import { ListStockTransfersUseCase } from "../../application/use-cases/list-stock-transfers"
import type { CreateCompletedTransferInput } from "../../domain/stock-transfer"
import { CreateCompletedStockTransferUseCase } from "../../application/use-cases/create-completed-stock-transfer"
import { PrismaStockTransferRepository, PrismaStockTransferQueryRepository, type InventoryTx } from "../../infrastructure/prisma/prisma-stock-transfer-repository"

/**
 * Thin adapter for listing stock transfers via Next.js API route.
 * Delegates to use case from inventory module.
 */
export async function listStockTransfersWithPrisma(
  tx: InventoryTx,
  filters: ListStockTransfersFilters,
) {
  const repository = new PrismaStockTransferQueryRepository(tx)
  const useCase = new ListStockTransfersUseCase(repository)

  return useCase.execute(filters)
}

/**
 * Thin adapter for creating a completed stock transfer via Next.js API route.
 * Delegates to use case from inventory module.
 */
export async function createCompletedStockTransferWithPrisma(
  tx: InventoryTx,
  input: CreateCompletedTransferInput,
) {
  const repository = new PrismaStockTransferRepository(tx)
  const useCase = new CreateCompletedStockTransferUseCase(repository)

  return useCase.execute(input)
}