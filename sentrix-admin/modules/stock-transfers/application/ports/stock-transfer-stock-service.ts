export interface StockTransferStockService {
  validateStockAvailability(
    catalogProductId: string,
    branchId: string,
    quantity: number,
  ): Promise<boolean>;
  adjustStock(
    catalogProductId: string,
    branchId: string | null,
    quantity: number,
    reason: "transfer",
  ): Promise<unknown>;
}
