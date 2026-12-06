import {
  assertValidUserInput,
  assertValidUserProfileUpdateInput,
  assertValidUserUpdateInput,
  UserDataExport,
  UserInput,
  UserProfileUpdateInput,
  UserPrivacySettings,
  isUserDomainError,
  isUserNotFoundError,
  isUserAlreadyExistsError,
  UserSettings,
  UserSettingsUpdate,
  UserValidationError,
  UserNotFoundError,
  UserAlreadyExistsError,
} from "../../domain/user"
import type {
  ChangeUserPasswordRepository,
  DeleteOwnAccountRepository,
  ListUserRepository,
  GetUserRepository,
  GetCurrentUserProfileRepository,
  GetUserByCiOrEmailRepository,
  GetUserProfileConflictRepository,
  CreateUserRepository,
  UpdateUserRepository,
  UpdateCurrentUserProfileRepository,
  DeleteUserRepository,
  ExportUserDataRepository,
  GetUserPrivacySettingsRepository,
  GetUserSettingsRepository,
  ResetUserSettingsRepository,
  UpdateUserPrivacySettingsRepository,
  UpdateUserSettingsRepository,
  UserResponse,
  GetUserByIdBasicRepository,
  GetCurrentUserAuthRepository,
  VerifyUserPasswordRepository,
  CountActiveAdminsRepository,
} from "../ports/user-repository"

export class ListUsersUseCase {
  constructor(private readonly repository: ListUserRepository) {}
  async execute(search?: string): Promise<UserResponse[]> {
    return this.repository.list(search)
  }
}

export class GetUserUseCase {
  constructor(private readonly repository: GetUserRepository) {}
  async execute(id: string): Promise<UserResponse> {
    const user = await this.repository.getById(id)
    if (!user) throw new UserNotFoundError()
    return user
  }
}

export class CreateUserUseCase {
  constructor(
    private readonly repository: CreateUserRepository,
    private readonly getByCiOrEmail: GetUserByCiOrEmailRepository,
  ) {}
  async execute(input: unknown): Promise<UserResponse> {
    try {
      assertValidUserInput(input)
    } catch (error) {
      if (isUserDomainError(error)) throw error
      throw new UserValidationError("INVALID_INPUT", "Datos inválidos")
    }
    const data = input as UserInput
    // Check if user already exists
    const existing = await this.getByCiOrEmail.getByCiOrEmail(data.ci, data.email)
    if (existing) throw new UserAlreadyExistsError()
    return this.repository.create(data)
  }
}

export class UpdateUserUseCase {
  constructor(
    private readonly repository: UpdateUserRepository,
    private readonly getById: GetUserRepository,
  ) {}
  async execute(id: string, input: unknown): Promise<UserResponse> {
    try {
      if (!id) throw new UserValidationError("INVALID_ID", "ID requerido")
      assertValidUserUpdateInput(input)
    } catch (error) {
      if (isUserDomainError(error)) throw error
      throw new UserValidationError("UPDATE_ERROR", "Error al actualizar usuario")
    }
    // Verify user exists
    const existing = await this.getById.getById(id)
    if (!existing) throw new UserNotFoundError()
    return this.repository.update(id, input as Partial<UserInput>)
  }
}

export class DeleteUserUseCase {
  constructor(private readonly repository: DeleteUserRepository) {}
  async execute(id: string): Promise<void> {
    if (!id) throw new UserValidationError("INVALID_ID", "ID requerido")
    return this.repository.delete(id)
  }
}

export class GetUserSettingsUseCase {
  constructor(private readonly repository: GetUserSettingsRepository) {}
  async execute(userId: string): Promise<UserSettings> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    return this.repository.getSettings(userId)
  }
}

export class UpdateUserSettingsUseCase {
  constructor(private readonly repository: UpdateUserSettingsRepository) {}
  async execute(userId: string, settings: UserSettingsUpdate): Promise<UserSettings> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    return this.repository.updateSettings(userId, settings)
  }
}

export class ResetUserSettingsUseCase {
  constructor(private readonly repository: ResetUserSettingsRepository) {}
  async execute(userId: string): Promise<UserSettings> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    return this.repository.resetSettings(userId)
  }
}

export class GetUserPrivacySettingsUseCase {
  constructor(private readonly repository: GetUserPrivacySettingsRepository) {}
  async execute(userId: string): Promise<UserPrivacySettings> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    return this.repository.getPrivacySettings(userId)
  }
}

export class UpdateUserPrivacySettingsUseCase {
  constructor(private readonly repository: UpdateUserPrivacySettingsRepository) {}
  async execute(
    userId: string,
    privacy: Partial<UserPrivacySettings>,
  ): Promise<UserPrivacySettings> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    return this.repository.updatePrivacySettings(userId, privacy)
  }
}

export class ChangeUserPasswordUseCase {
  constructor(private readonly repository: ChangeUserPasswordRepository) {}
  async execute(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    if (!currentPassword || !newPassword) {
      throw new UserValidationError("INVALID_PASSWORD", "Las contraseñas son requeridas")
    }
    return this.repository.changePassword(userId, currentPassword, newPassword)
  }
}

export class ExportUserDataUseCase {
  constructor(private readonly repository: ExportUserDataRepository) {}
  async execute(userId: string): Promise<UserDataExport> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    return this.repository.exportUserData(userId)
  }
}

export class GetCurrentUserProfileUseCase {
  constructor(private readonly repository: GetCurrentUserProfileRepository) {}
  async execute(userId: string): Promise<UserResponse> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    const user = await this.repository.getCurrentProfile(userId)
    if (!user) throw new UserNotFoundError()
    return user
  }
}

export class UpdateCurrentUserProfileUseCase {
  constructor(
    private readonly repository: UpdateCurrentUserProfileRepository,
    private readonly getCurrentProfileRepository: GetCurrentUserProfileRepository,
    private readonly conflictRepository: GetUserProfileConflictRepository,
  ) {}

  async execute(userId: string, input: unknown): Promise<UserResponse> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    try {
      assertValidUserProfileUpdateInput(input)
    } catch (error) {
      if (isUserDomainError(error)) throw error
      throw new UserValidationError("INVALID_INPUT", "Datos invalidos")
    }

    const existing = await this.getCurrentProfileRepository.getCurrentProfile(userId)
    if (!existing) throw new UserNotFoundError()

    const data = input as UserProfileUpdateInput
    const normalizedCi = data.ci?.trim() || ""
    const normalizedEmail = data.email.trim().toLowerCase()

    const conflict = await this.conflictRepository.getByCiOrEmail(normalizedCi, normalizedEmail)
    if (conflict && conflict.id !== userId) {
      throw new UserAlreadyExistsError()
    }

    return this.repository.updateCurrentProfile(userId, {
      ci: normalizedCi || null,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email: normalizedEmail,
      phone: data.phone?.trim() || null,
      address: data.address?.trim() || null,
    })
  }
}

export class DeleteOwnAccountUseCase {
  constructor(private readonly repository: DeleteOwnAccountRepository) {}

  async execute(userId: string, password: string): Promise<void> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    if (!password) {
      throw new UserValidationError("INVALID_PASSWORD", "La contrasena es requerida")
    }
    return this.repository.deleteOwnAccount(userId, password)
  }
}

export class UpdateManagedUserUseCase {
  constructor(
    private readonly repository: UpdateUserRepository,
    private readonly getById: GetUserRepository,
    private readonly conflictRepository: GetUserByCiOrEmailRepository,
  ) {}

  async execute(id: string, input: unknown): Promise<UserResponse> {
    try {
      if (!id) throw new UserValidationError("INVALID_ID", "ID requerido")
      assertValidUserUpdateInput(input)
    } catch (error) {
      if (isUserDomainError(error)) throw error
      throw new UserValidationError("UPDATE_ERROR", "Error al actualizar usuario")
    }

    const existing = await this.getById.getById(id)
    if (!existing) throw new UserNotFoundError()

    const data = input as Partial<UserInput>
    if (data.ci || data.email) {
      const conflict = await this.conflictRepository.getByCiOrEmail(data.ci || "", data.email || "")
      if (conflict && conflict.id !== id) {
        throw new UserAlreadyExistsError()
      }
    }

    return this.repository.update(id, data)
  }
}

export class DeleteManagedUserUseCase {
  constructor(
    private readonly repository: DeleteUserRepository,
    private readonly getById: GetUserRepository,
  ) {}

  async execute(id: string): Promise<void> {
    if (!id) throw new UserValidationError("INVALID_ID", "ID requerido")
    const existing = await this.getById.getById(id)
    if (!existing) throw new UserNotFoundError()
    return this.repository.delete(id)
  }
}

export class ToggleUserStatusUseCase {
  constructor(
    private readonly repository: UpdateUserRepository,
    private readonly getById: GetUserRepository,
  ) {}

  async execute(id: string, status: "active" | "inactive"): Promise<UserResponse> {
    if (!id) throw new UserValidationError("INVALID_ID", "ID requerido")
    if (status !== "active" && status !== "inactive") {
      throw new UserValidationError("INVALID_STATUS", "El estado debe ser 'active' o 'inactive'")
    }

    const existing = await this.getById.getById(id)
    if (!existing) throw new UserNotFoundError()

    return this.repository.update(id, { status })
  }
}

export class GetUserByIdBasicUseCase {
  constructor(private readonly repository: GetUserByIdBasicRepository) {}
  async execute(id: string): Promise<{ id: string; firstName: string; lastName: string } | null> {
    if (!id) throw new UserValidationError("INVALID_ID", "ID requerido")
    return this.repository.getByIdBasic(id)
  }
}

export class GetCurrentUserAuthUseCase {
  constructor(private readonly repository: GetCurrentUserAuthRepository) {}
  async execute(userId: string): Promise<{ id: string; roleName: string | null; isAdmin: boolean } | null> {
    if (!userId) throw new UserValidationError("INVALID_ID", "ID requerido")
    return this.repository.getCurrentUserAuth(userId)
  }
}

export class DeleteUserWithAuthUseCase {
  constructor(
    private readonly deleteRepository: DeleteUserRepository,
    private readonly getRepository: GetUserRepository,
    private readonly verifyPasswordRepository: VerifyUserPasswordRepository,
    private readonly countAdminsRepository: CountActiveAdminsRepository,
  ) {}

  async execute(id: string, password?: string): Promise<void> {
    if (!id) throw new UserValidationError("INVALID_ID", "ID requerido")

    const existing = await this.getRepository.getById(id)
    if (!existing) throw new UserNotFoundError()

    // Password verification (if provided)
    if (password !== undefined) {
      const isValidPassword = await this.verifyPasswordRepository.verifyPassword(id, password)
      if (!isValidPassword) {
        throw new UserValidationError("INVALID_PASSWORD", "Contraseña incorrecta")
      }
    }

    // Admin count check
    const roleName = existing.role?.toLowerCase()
    if (roleName === "admin" || roleName === "administrador") {
      const adminCount = await this.countAdminsRepository.countActiveAdmins(id)
      if (adminCount === 0) {
        throw new UserValidationError("ADMIN_COUNT", "No puedes eliminar el último administrador del sistema")
      }
    }

    await this.deleteRepository.delete(id)
  }
}
