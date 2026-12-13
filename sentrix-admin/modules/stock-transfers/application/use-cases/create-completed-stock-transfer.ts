import {
  assertValidCompletedTransferInput,
  assertValidTransferDetails,
  type CreateCompletedTransferInput,
} from "../../domain/stock-transfer";
import { StockTransferDomainError } from "../../domain/errors";
import type {
  CompletedStockTransferRecord,
  StockTransferRepository,
} from "../ports/stock-transfer-repository";
import type { StockTransferStockService } from "../ports/stock-transfer-stock-service";

export interface CreateCompletedStockTransferOptions {
  requireUserId?: boolean;
}

export class CreateCompletedStockTransferUseCase {
  constructor(
    private readonly repository: StockTransferRepository,
    private readonly stockService?: StockTransferStockService,
    private readonly options: CreateCompletedStockTransferOptions = {},
  ) {}

  async execute(
    input: CreateCompletedTransferInput,
  ): Promise<CompletedStockTransferRecord> {
    if (this.options.requireUserId === false) {
      assertValidTransferDetails(input);
    } else {
      assertValidCompletedTransferInput(input);
    }

    const transfer = await this.repository.createCompletedTransferRecord({
      fromBranchId: input.fromBranchId,
      toBranchId: input.toBranchId,
      userId: input.userId,
      notes: input.notes,
      items: input.items,
    });

    for (const item of input.items) {
      if (this.stockService) {
        const isAvailable = await this.stockService.validateStockAvailability(
          item.catalogProductId,
          input.fromBranchId,
          item.quantity,
        );

        if (!isAvailable) {
          throw new StockTransferDomainError(
            `Stock insuficiente en sucursal de origen para: ${item.catalogProductId}`,
          );
        }

        await this.stockService.adjustStock(
          item.catalogProductId,
          input.fromBranchId,
          -item.quantity,
          "transfer",
        );
      } else {
        const fromProduct = await this.repository.findBranchProduct(
          item.catalogProductId,
          input.fromBranchId,
        );

        if (!fromProduct) {
          throw new StockTransferDomainError(
            `Producto no encontrado en sucursal de origen: ${item.catalogProductId}`,
          );
        }

        if (fromProduct.stock < item.quantity) {
          throw new StockTransferDomainError(
            `Stock insuficiente en sucursal de origen para: ${fromProduct.name}`,
          );
        }

        await this.repository.decrementProductStock(
          fromProduct.id,
          item.quantity,
        );
      }

      const toProduct = await this.repository.ensureBranchProductFromCatalog({
        catalogProductId: item.catalogProductId,
        branchId: input.toBranchId,
        preferredProductId: input.preferredDestinationProductId,
      });

      await this.repository.incrementProductStock(toProduct.id, item.quantity);
    }

    return transfer;
  }
}
