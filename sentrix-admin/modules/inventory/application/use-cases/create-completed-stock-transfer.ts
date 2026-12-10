import {
  assertValidCompletedTransferInput,
  type CreateCompletedTransferInput,
} from "@/modules/inventory/domain/stock-transfer"
import { InventoryDomainError } from "@/modules/inventory/domain/errors"
import type {
  CompletedStockTransferRecord,
  StockTransferRepository,
} from "@/modules/inventory/application/ports/stock-transfer-repository"
import type { StockAdjustmentReason } from "@/modules/inventory/domain/types/stock-movement"

/**
 * Application-layer port for stock movement operations.
 * Implementation lives in infrastructure.
 */
export interface StockMovementService {
  validateStockAvailability(
    catalogProductId: string,
    branchId: string,
    quantity: number,
  ): Promise<boolean>
  adjustStock(
    catalogProductId: string,
    branchId: string | null,
    quantity: number,
    reason: StockAdjustmentReason,
  ): Promise<unknown>
}

export class CreateCompletedStockTransferUseCase {
  constructor(
    private readonly repository: StockTransferRepository,
    private readonly stockService: StockMovementService,
  ) {}

  async execute(input: CreateCompletedTransferInput): Promise<CompletedStockTransferRecord> {
    assertValidCompletedTransferInput(input)

    const transfer = await this.repository.createCompletedTransferRecord({
      fromBranchId: input.fromBranchId,
      toBranchId: input.toBranchId,
      userId: input.userId,
      notes: input.notes,
      items: input.items,
    })

    for (const item of input.items) {
      const isAvailable = await this.stockService.validateStockAvailability(
        item.catalogProductId,
        input.fromBranchId,
        item.quantity,
      )

      if (!isAvailable) {
        throw new InventoryDomainError(
          `Stock insuficiente en sucursal de origen para: ${item.catalogProductId}`,
        )
      }

      await this.stockService.adjustStock(
        item.catalogProductId,
        input.fromBranchId,
        -item.quantity,
        "transfer" as StockAdjustmentReason,
      )

      const toProduct = await this.repository.ensureBranchProductFromCatalog({
        catalogProductId: item.catalogProductId,
        branchId: input.toBranchId,
        preferredProductId: input.preferredDestinationProductId,
      })

      await this.repository.incrementProductStock(toProduct.id, item.quantity)
    }

    return transfer
  }
}