import { type CreateCompletedTransferInput } from "@/modules/inventory/domain/stock-transfer";
import { InventoryDomainError } from "@/modules/inventory/domain/errors";
import type {
  CompletedStockTransferRecord,
  StockTransferRepository,
} from "@/modules/inventory/application/ports/stock-transfer-repository";
import type { StockAdjustmentReason } from "@/modules/inventory/domain/types/stock-movement";
import { StockTransferDomainError } from "@/modules/stock-transfers/domain/errors";
import { CreateCompletedStockTransferUseCase as SharedCreateCompletedStockTransferUseCase } from "@/modules/stock-transfers/application/use-cases/create-completed-stock-transfer";

export interface StockMovementService {
  validateStockAvailability(
    catalogProductId: string,
    branchId: string,
    quantity: number,
  ): Promise<boolean>;
  adjustStock(
    catalogProductId: string,
    branchId: string | null,
    quantity: number,
    reason: StockAdjustmentReason,
  ): Promise<unknown>;
}

export class CreateCompletedStockTransferUseCase {
  constructor(
    private readonly repository: StockTransferRepository,
    private readonly stockService: StockMovementService,
  ) {}

  async execute(
    input: CreateCompletedTransferInput,
  ): Promise<CompletedStockTransferRecord> {
    try {
      const useCase = new SharedCreateCompletedStockTransferUseCase(
        this.repository,
        this.stockService,
        { requireUserId: false },
      );
      return await useCase.execute(input);
    } catch (error) {
      if (error instanceof StockTransferDomainError) {
        throw new InventoryDomainError(error.message);
      }
      throw error;
    }
  }
}
