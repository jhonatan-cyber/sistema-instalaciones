export interface DeletePurchaseRepository {
  delete(id: string): Promise<unknown>
}
