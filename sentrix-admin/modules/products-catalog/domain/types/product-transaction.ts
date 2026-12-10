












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




export interface Database extends TransactionClient {
  $transaction<T>(
    fn: (tx: TransactionClient) => Promise<T>,
    options?: { maxWait?: number; timeout?: number },
  ): Promise<T>
}