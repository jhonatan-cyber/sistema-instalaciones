export interface SaleDetailsRepository {
  getById(id: string): Promise<unknown | null>
}
