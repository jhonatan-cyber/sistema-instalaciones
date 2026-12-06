import {
  assertValidPayrollSettingsInput,
  assertValidPayrollSettingsUpdateInput,
  PayrollSettingsInput,
  PayrollSettingsUpdateInput,
  applyDefaultsToInput,
  isPayrollSettingsDomainError,
  PayrollSettingsValidationError,
  PayrollSettingsNotFoundError,
  PayrollSettingsAlreadyExistsError,
  UserNotFoundError,
  isPayrollSettingsNotFoundError,
  isPayrollSettingsAlreadyExistsError,
  isUserNotFoundError,
} from "../../domain/payroll-settings"
import type {
  GetPayrollSettingsRepository,
  CreatePayrollSettingsRepository,
  UpdatePayrollSettingsRepository,
  PayrollSettingsResponse,
} from "../ports/payroll-settings-repository"

export class GetPayrollSettingsUseCase {
  constructor(private readonly repository: GetPayrollSettingsRepository) {}
  async execute(userId: string): Promise<PayrollSettingsResponse> {
    if (!userId) {
      throw new PayrollSettingsValidationError("INVALID_USER_ID", "userId es requerido")
    }
    const settings = await this.repository.getByUserId(userId)
    if (!settings) {
      throw new PayrollSettingsNotFoundError()
    }
    return settings
  }
}

export class CreatePayrollSettingsUseCase {
  constructor(
    private readonly repository: CreatePayrollSettingsRepository,
    private readonly getByUserId: GetPayrollSettingsRepository,
  ) {}
  async execute(input: unknown): Promise<PayrollSettingsResponse> {
    try {
      assertValidPayrollSettingsInput(input)
    } catch (error) {
      if (isPayrollSettingsDomainError(error)) throw error
      throw new PayrollSettingsValidationError(
        "INVALID_INPUT",
        "Datos inválidos",
      )
    }
    const data = input as PayrollSettingsInput

    // Verify user exists via getByUserId which should throw UserNotFoundError
    const existingSettings = await this.getByUserId.getByUserId(data.userId)
    if (existingSettings) {
      throw new PayrollSettingsAlreadyExistsError()
    }

    // Apply defaults
    const finalInput = applyDefaultsToInput(data)
    return this.repository.create(finalInput)
  }
}

export class UpdatePayrollSettingsUseCase {
  constructor(
    private readonly repository: UpdatePayrollSettingsRepository,
    private readonly getByUserId: GetPayrollSettingsRepository,
  ) {}
  async execute(
    userId: string,
    input: unknown,
  ): Promise<PayrollSettingsResponse> {
    try {
      if (!userId) {
        throw new PayrollSettingsValidationError(
          "INVALID_USER_ID",
          "userId es requerido",
        )
      }
      assertValidPayrollSettingsUpdateInput(input)
    } catch (error) {
      if (isPayrollSettingsDomainError(error)) throw error
      throw new PayrollSettingsValidationError(
        "UPDATE_ERROR",
        "Error al actualizar configuración",
      )
    }

    // Verify user exists by trying to get settings
    // If not found, we'll create with defaults in the repository
    const data = input as PayrollSettingsUpdateInput
    return this.repository.update(userId, data)
  }
}