export interface UpdateSaleInstallationRepository {
  updateStatus(input: { saleId: string; status: string }): Promise<unknown>
}
