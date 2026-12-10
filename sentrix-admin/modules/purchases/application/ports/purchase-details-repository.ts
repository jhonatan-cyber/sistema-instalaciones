export interface PurchaseDetailsRepository {
  getById(id: string): Promise<unknown | null>
}
