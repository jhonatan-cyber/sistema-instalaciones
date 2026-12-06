import type {
  UserDataExport,
  UserInput,
  UserProfileUpdateInput,
  UserPrivacySettings,
  UserSettings,
  UserSettingsUpdate,
} from "../../domain/user"
import type { UserResponse } from "../../application/ports/user-repository"
import {
  ChangeUserPasswordUseCase,
  CreateUserUseCase,
  DeleteManagedUserUseCase,
  DeleteOwnAccountUseCase,
  DeleteUserUseCase,
  ExportUserDataUseCase,
  GetCurrentUserProfileUseCase,
  GetUserPrivacySettingsUseCase,
  GetUserSettingsUseCase,
  GetUserUseCase,
  ListUsersUseCase,
  ResetUserSettingsUseCase,
  ToggleUserStatusUseCase,
  UpdateCurrentUserProfileUseCase,
  UpdateManagedUserUseCase,
  UpdateUserPrivacySettingsUseCase,
  UpdateUserSettingsUseCase,
  UpdateUserUseCase,
  GetUserByIdBasicUseCase,
  GetCurrentUserAuthUseCase,
  DeleteUserWithAuthUseCase,
} from "../../application/use-cases/user-use-cases"
import {
  PrismaChangeUserPasswordRepository,
  PrismaCreateUserRepository,
  PrismaDeleteOwnAccountRepository,
  PrismaDeleteUserRepository,
  PrismaExportUserDataRepository,
  PrismaGetCurrentUserProfileRepository,
  PrismaGetUserByCiOrEmailRepository,
  PrismaGetUserProfileConflictRepository,
  PrismaGetUserPrivacySettingsRepository,
  PrismaGetUserRepository,
  PrismaGetUserSettingsRepository,
  PrismaListUserRepository,
  PrismaResetUserSettingsRepository,
  PrismaUpdateCurrentUserProfileRepository,
  PrismaUpdateUserPrivacySettingsRepository,
  PrismaUpdateUserRepository,
  PrismaUpdateUserSettingsRepository,
  PrismaGetUserByIdBasicRepository,
  PrismaGetCurrentUserAuthRepository,
  PrismaVerifyUserPasswordRepository,
  PrismaCountActiveAdminsRepository,
} from "../../infrastructure/prisma/prisma-user-repository"

const listUseCase = new ListUsersUseCase(new PrismaListUserRepository())
const getUseCase = new GetUserUseCase(new PrismaGetUserRepository())
const createUseCase = new CreateUserUseCase(
  new PrismaCreateUserRepository(),
  new PrismaGetUserByCiOrEmailRepository(),
)
const updateUseCase = new UpdateUserUseCase(
  new PrismaUpdateUserRepository(),
  new PrismaGetUserRepository(),
)
const deleteUseCase = new DeleteUserUseCase(new PrismaDeleteUserRepository())
const getUserSettingsUseCase = new GetUserSettingsUseCase(
  new PrismaGetUserSettingsRepository(),
)
const updateUserSettingsUseCase = new UpdateUserSettingsUseCase(
  new PrismaUpdateUserSettingsRepository(),
)
const resetUserSettingsUseCase = new ResetUserSettingsUseCase(
  new PrismaResetUserSettingsRepository(),
)
const getUserPrivacySettingsUseCase = new GetUserPrivacySettingsUseCase(
  new PrismaGetUserPrivacySettingsRepository(),
)
const updateUserPrivacySettingsUseCase = new UpdateUserPrivacySettingsUseCase(
  new PrismaUpdateUserPrivacySettingsRepository(),
)
const changeUserPasswordUseCase = new ChangeUserPasswordUseCase(
  new PrismaChangeUserPasswordRepository(),
)
const exportUserDataUseCase = new ExportUserDataUseCase(
  new PrismaExportUserDataRepository(),
)
const getCurrentUserProfileUseCase = new GetCurrentUserProfileUseCase(
  new PrismaGetCurrentUserProfileRepository(),
)
const updateCurrentUserProfileUseCase = new UpdateCurrentUserProfileUseCase(
  new PrismaUpdateCurrentUserProfileRepository(),
  new PrismaGetCurrentUserProfileRepository(),
  new PrismaGetUserProfileConflictRepository(),
)
const deleteOwnAccountUseCase = new DeleteOwnAccountUseCase(
  new PrismaDeleteOwnAccountRepository(),
)
const updateManagedUserUseCase = new UpdateManagedUserUseCase(
  new PrismaUpdateUserRepository(),
  new PrismaGetUserRepository(),
  new PrismaGetUserByCiOrEmailRepository(),
)
const deleteManagedUserUseCase = new DeleteManagedUserUseCase(
  new PrismaDeleteUserRepository(),
  new PrismaGetUserRepository(),
)
const toggleUserStatusUseCase = new ToggleUserStatusUseCase(
  new PrismaUpdateUserRepository(),
  new PrismaGetUserRepository(),
)
const getUserByIdBasicUseCase = new GetUserByIdBasicUseCase(
  new PrismaGetUserByIdBasicRepository(),
)
const getCurrentUserAuthUseCase = new GetCurrentUserAuthUseCase(
  new PrismaGetCurrentUserAuthRepository(),
)
const deleteUserWithAuthUseCase = new DeleteUserWithAuthUseCase(
  new PrismaDeleteUserRepository(),
  new PrismaGetUserRepository(),
  new PrismaVerifyUserPasswordRepository(),
  new PrismaCountActiveAdminsRepository(),
)

export async function listUsersWithPrisma(search?: string): Promise<UserResponse[]> {
  return listUseCase.execute(search)
}

export async function getUserWithPrisma(id: string): Promise<UserResponse | null> {
  return getUseCase.execute(id)
}

export interface CurrentUserAuth {
  id: string
  roleName: string | null
  isAdmin: boolean
}

export async function getCurrentUserForAuthWithPrisma(
  userId: string,
): Promise<CurrentUserAuth | null> {
  return getCurrentUserAuthUseCase.execute(userId)
}

export async function getUserByIdWithPrisma(userId: string): Promise<{
  id: string
  firstName: string
  lastName: string
} | null> {
  return getUserByIdBasicUseCase.execute(userId)
}

export async function createUserWithPrisma(input: unknown): Promise<UserResponse> {
  return createUseCase.execute(input)
}

export async function updateUserWithPrisma(
  id: string,
  input: unknown,
): Promise<UserResponse> {
  return updateUseCase.execute(id, input)
}

export async function deleteUserWithPrisma(
  id: string,
  password?: string,
): Promise<void> {
  return deleteUserWithAuthUseCase.execute(id, password)
}

export async function getUserSettingsWithPrisma(userId: string): Promise<UserSettings> {
  return getUserSettingsUseCase.execute(userId)
}

export async function updateUserSettingsWithPrisma(
  userId: string,
  settings: UserSettingsUpdate,
): Promise<UserSettings> {
  return updateUserSettingsUseCase.execute(userId, settings)
}

export async function resetUserSettingsWithPrisma(userId: string): Promise<UserSettings> {
  return resetUserSettingsUseCase.execute(userId)
}

export async function getUserPrivacySettingsWithPrisma(
  userId: string,
): Promise<UserPrivacySettings> {
  return getUserPrivacySettingsUseCase.execute(userId)
}

export async function updateUserPrivacySettingsWithPrisma(
  userId: string,
  privacy: Partial<UserPrivacySettings>,
): Promise<UserPrivacySettings> {
  return updateUserPrivacySettingsUseCase.execute(userId, privacy)
}

export async function changeUserPasswordWithPrisma(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  return changeUserPasswordUseCase.execute(userId, currentPassword, newPassword)
}

export async function exportUserDataWithPrisma(userId: string): Promise<UserDataExport> {
  return exportUserDataUseCase.execute(userId)
}

export async function getCurrentUserProfileWithPrisma(userId: string): Promise<UserResponse> {
  return getCurrentUserProfileUseCase.execute(userId)
}

export async function updateCurrentUserProfileWithPrisma(
  userId: string,
  input: unknown,
): Promise<UserResponse> {
  return updateCurrentUserProfileUseCase.execute(userId, input)
}

export async function deleteOwnAccountWithPrisma(
  userId: string,
  password: string,
): Promise<void> {
  return deleteOwnAccountUseCase.execute(userId, password)
}

export async function updateManagedUserWithPrisma(
  id: string,
  input: unknown,
): Promise<UserResponse> {
  return updateManagedUserUseCase.execute(id, input)
}

export async function deleteManagedUserWithPrisma(id: string): Promise<void> {
  return deleteManagedUserUseCase.execute(id)
}

export async function toggleUserStatusWithPrisma(
  id: string,
  status: "active" | "inactive",
): Promise<UserResponse> {
  return toggleUserStatusUseCase.execute(id, status)
}

export type {
  UserInput,
  UserProfileUpdateInput,
  UserResponse,
  UserSettings,
  UserPrivacySettings,
  UserDataExport,
  UserSettingsUpdate,
}
