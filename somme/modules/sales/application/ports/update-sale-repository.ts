import type { UpdateSaleInput, FullUpdateSaleInput } from "../../domain/update-sale"

/**
 * Repository for partial sale updates (installation status, assignee, cancellation).
 * Only mutates a subset of fields — never replaces items or recalculates totals.
 */
export interface PartialUpdateSaleRepository {
  update(input: UpdateSaleInput): Promise<unknown>
}

/**
 * Repository for full sale updates (items, totals, client data, payment method).
 * Replaces all items, recalculates stock, and updates cash records.
 */
export interface FullUpdateSaleRepository {
  updateFull(input: FullUpdateSaleInput): Promise<unknown>
}
