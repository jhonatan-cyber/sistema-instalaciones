import {
  assertValidInstallationKitInput,
  isInstallationKitDomainError,
  InstallationKitValidationError,
  InstallationKitNotFoundError,
  InstallationKitInput,
  InstallationKitListParams,
  isInstallationKitAlreadyUsedError,
} from "../../domain/installation-kit"
import type {
  ListInstallationKitRepository,
  GetInstallationKitRepository,
  CreateInstallationKitRepository,
  UpdateInstallationKitRepository,
  DeleteInstallationKitRepository,
  ToggleInstallationKitStatusRepository,
  CountInstallationKitUsageRepository,
  InstallationKitResponse,
  InstallationKitListResponse,
} from "../ports/installation-kit-repository"

export class ListInstallationKitsUseCase {
  constructor(private readonly repository: ListInstallationKitRepository) {}
  async execute(
    params: InstallationKitListParams
  ): Promise<InstallationKitListResponse> {
    return this.repository.list(params)
  }
}

export class GetInstallationKitUseCase {
  constructor(private readonly repository: GetInstallationKitRepository) {}
  async execute(id: string): Promise<InstallationKitResponse> {
    const kit = await this.repository.getById(id)
    if (!kit) throw new InstallationKitNotFoundError()
    return kit
  }
}

export class CreateInstallationKitUseCase {
  constructor(private readonly repository: CreateInstallationKitRepository) {}
  async execute(input: unknown): Promise<InstallationKitResponse> {
    try {
      assertValidInstallationKitInput(input)
    } catch (error) {
      if (isInstallationKitDomainError(error)) throw error
      throw new InstallationKitValidationError("INVALID_INPUT", "Datos inválidos")
    }
    return this.repository.create(input as InstallationKitInput)
  }
}

export class UpdateInstallationKitUseCase {
  constructor(private readonly repository: UpdateInstallationKitRepository) {}
  async execute(
    id: string,
    input: unknown
  ): Promise<InstallationKitResponse> {
    // Verify the kit exists first
    const existingKit = await this.repository.getById(id)
    if (!existingKit) throw new InstallationKitNotFoundError()

    try {
      assertValidInstallationKitInput(input)
    } catch (error) {
      if (isInstallationKitDomainError(error)) throw error
      throw new InstallationKitValidationError("INVALID_INPUT", "Datos inválidos")
    }

    return this.repository.update(id, input as InstallationKitInput)
  }
}

export class DeleteInstallationKitUseCase {
  constructor(private readonly repository: DeleteInstallationKitRepository) {}
  async execute(id: string): Promise<void> {
    // Verify the kit exists first
    const existingKit = await this.repository.getById(id)
    if (!existingKit) throw new InstallationKitNotFoundError()

    return this.repository.delete(id)
  }
}

export class ToggleInstallationKitStatusUseCase {
  constructor(
    private readonly getRepository: GetInstallationKitRepository,
    private readonly toggleRepository: ToggleInstallationKitStatusRepository
  ) {}
  async execute(id: string): Promise<InstallationKitResponse> {
    const kit = await this.getRepository.getById(id)
    if (!kit) throw new InstallationKitNotFoundError()
    return this.toggleRepository.toggleStatus(id)
  }
}

export class CanDeleteInstallationKitUseCase {
  constructor(private readonly repository: CountInstallationKitUsageRepository) {}
  async execute(id: string): Promise<{ canDelete: boolean; usageCount: number }> {
    const usageCount = await this.repository.countUsages(id)
    return {
      canDelete: usageCount === 0,
      usageCount,
    }
  }
}