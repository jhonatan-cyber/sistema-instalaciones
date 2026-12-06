export interface DeleteSaleRepository {
  delete(id: string): Promise<unknown>
}
