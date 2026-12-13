import {
  assertValidTransferDetails,
  type CreateCompletedTransferInput,
} from "@/modules/stock-transfers/domain/stock-transfer";
import { StockTransferDomainError } from "@/modules/stock-transfers/domain/errors";
import { InventoryDomainError } from "./errors";

export type {
  CreateCompletedTransferInput,
  TransferItemInput,
} from "@/modules/stock-transfers/domain/stock-transfer";
export { validateTransferItems } from "@/modules/stock-transfers/domain/stock-transfer";

export function assertValidCompletedTransferInput(
  input: CreateCompletedTransferInput,
) {
  try {
    assertValidTransferDetails(input);
  } catch (error) {
    if (error instanceof StockTransferDomainError) {
      throw new InventoryDomainError(error.message);
    }
    throw error;
  }
}
