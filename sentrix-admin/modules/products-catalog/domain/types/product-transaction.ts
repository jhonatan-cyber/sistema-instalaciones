/**
 * Clean Architecture equivalent types for product transaction operations.
 * These types are PURE domain types - NO infrastructure imports allowed.
 *
 * TransactionClient represents the minimal interface needed for domain services
 * to coordinate database operations without knowing about Prisma specifics.
 */

/**
 * Minimal transaction client interface for domain layer.
 * This is a pure type definition - no concrete implementation here.
 * The actual implementation (Prisma TransactionClient) lives in infrastructure.
 */
export interface TransactionClient {
  product: {
    findUnique(args: { where: { id: string } }): Promise<unknown>
    findMany(args: unknown): Promise<unknown[]>
    create(args: unknown): Promise<unknown>
    update(args: unknown): Promise<unknown>
    delete(args: unknown): Promise<unknown>
    updateMany(args: unknown): Promise<unknown>
  }
  productCatalog: {
    findUnique(args: unknown): Promise<unknown>
    findMany(args: unknown): Promise<unknown[]>
    create(args: unknown): Promise<unknown>
    update(args: unknown): Promise<unknown>
    delete(args: unknown): Promise<unknown>
  }
  productBranchInventory: {
    findFirst(args: unknown): Promise<unknown>
    findMany(args: unknown): Promise<unknown[]>
    upsert(args: unknown): Promise<unknown>
    update(args: unknown): Promise<unknown>
    delete(args: unknown): Promise<unknown>
  }
  saleItem: {
    updateMany(args: unknown): Promise<unknown>
  }
  purchaseItem: {
    updateMany(args: unknown): Promise<unknown>
  }
  quotationItem: {
    updateMany(args: unknown): Promise<unknown>
  }
  withdrawal: {
    updateMany(args: unknown): Promise<unknown>
  }
  stockEntry: {
    updateMany(args: unknown): Promise<unknown>
  }
  stockTransferItem: {
    updateMany(args: unknown): Promise<unknown>
  }
  storeOrderItem: {
    updateMany(args: unknown): Promise<unknown>
  }
}

/**
 * Extended transaction interface with $transaction support
 */
export interface Database extends TransactionClient {
  $transaction<T>(
    fn: (tx: TransactionClient) => Promise<T>,
    options?: { maxWait?: number; timeout?: number },
  ): Promise<T>
}