import { assertValidSaleInstallationStatus } from "../../domain/update-sale-installation"
import type { UpdateSaleInstallationRepository } from "../ports/update-sale-installation-repository"

export class UpdateSaleInstallationUseCase {
  constructor(private readonly repository: UpdateSaleInstallationRepository) {}

  async execute(input: { saleId: string; status: string }) {
    assertValidSaleInstallationStatus(input.status)
    return this.repository.updateStatus(input)
  }
}
