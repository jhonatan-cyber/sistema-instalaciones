import type {
  CreateInstallationInput,
  InstallationAccessContext,
  InstallationVehicleProduct,
  ListInstallationsFilters,
  UpdateInstallationInput,
} from "../../domain/installation"
import type {
  ListInstallationsRepository,
  GetInstallationRepository,
  InstallationVehicleProductsRepository,
  InstallationResponse,
  UpdateInstallationRepository,
  DeleteInstallationRepository,
  CreateInstallationRepository,
} from "../ports/installation-repository"

export class ListInstallationsUseCase {
  constructor(private readonly repository: ListInstallationsRepository) {}

  async execute(filters: ListInstallationsFilters): Promise<InstallationResponse[]> {
    return this.repository.list(filters)
  }
}

export class GetInstallationUseCase {
  constructor(private readonly repository: GetInstallationRepository) {}

  async execute(id: string, filters: ListInstallationsFilters): Promise<InstallationResponse | null> {
    return this.repository.getById(id, filters)
  }
}

export class UpdateInstallationUseCase {
  constructor(private readonly repository: UpdateInstallationRepository) {}

  async execute(
    id: string,
    input: UpdateInstallationInput,
    userId: string,
  ): Promise<InstallationResponse> {
    return this.repository.update(id, input, userId)
  }
}

export class DeleteInstallationUseCase {
  constructor(private readonly repository: DeleteInstallationRepository) {}

  async execute(id: string): Promise<void> {
    return this.repository.delete(id)
  }
}

export class CreateInstallationUseCase {
  constructor(private readonly repository: CreateInstallationRepository) {}

  async execute(input: CreateInstallationInput, userId: string): Promise<InstallationResponse> {
    return this.repository.create(input, userId)
  }
}

export class GetInstallationVehicleProductsUseCase {
  constructor(private readonly repository: InstallationVehicleProductsRepository) {}

  async execute(
    id: string,
    context: InstallationAccessContext,
  ): Promise<InstallationVehicleProduct[]> {
    return this.repository.listVehicleProductsForInstallation(id, context)
  }
}
