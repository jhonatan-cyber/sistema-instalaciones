import type {
  UserDataExport,
  UserInput,
  UserProfileUpdateInput,
  UserPrivacySettings,
  UserSettings,
  UserSettingsUpdate,
} from "../../domain/user"

export interface UserResponse {
  id: string
  ci: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  roleId: string | null
  role: string | null
  roleDetails?: {
    id: string
    name: string
    description: string | null
  } | null
  branchId: string | null
  branch?: {
    id: string
    name: string
  } | null
  address: string | null
  image: string | null
  status: string
  createdAt: string
  payrollSettings?: {
    salaryType: string
    baseSalary: number
    hourlyRate: number
    transportAllowance: number
    foodAllowance: number
  } | null
}

export interface ListUserRepository {
  list(search?: string): Promise<UserResponse[]>
}

export interface GetUserRepository {
  getById(id: string): Promise<UserResponse | null>
}

export interface GetUserByCiOrEmailRepository {
  getByCiOrEmail(ci: string, email: string): Promise<UserResponse | null>
}

export interface CreateUserRepository {
  create(input: UserInput): Promise<UserResponse>
}

export interface UpdateUserRepository {
  update(id: string, input: Partial<UserInput>): Promise<UserResponse>
}

export interface DeleteUserRepository {
  delete(id: string): Promise<void>
}

export interface GetUserSettingsRepository {
  getSettings(userId: string): Promise<UserSettings>
}

export interface UpdateUserSettingsRepository {
  updateSettings(userId: string, settings: UserSettingsUpdate): Promise<UserSettings>
}

export interface ResetUserSettingsRepository {
  resetSettings(userId: string): Promise<UserSettings>
}

export interface GetUserPrivacySettingsRepository {
  getPrivacySettings(userId: string): Promise<UserPrivacySettings>
}

export interface UpdateUserPrivacySettingsRepository {
  updatePrivacySettings(
    userId: string,
    privacy: Partial<UserPrivacySettings>,
  ): Promise<UserPrivacySettings>
}

export interface ChangeUserPasswordRepository {
  changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void>
}

export interface ExportUserDataRepository {
  exportUserData(userId: string): Promise<UserDataExport>
}

export interface GetCurrentUserProfileRepository {
  getCurrentProfile(userId: string): Promise<UserResponse | null>
}

export interface GetUserProfileConflictRepository {
  getByCiOrEmail(ci: string, email: string): Promise<UserResponse | null>
}

export interface UpdateCurrentUserProfileRepository {
  updateCurrentProfile(userId: string, input: UserProfileUpdateInput): Promise<UserResponse>
}

export interface DeleteOwnAccountRepository {
  deleteOwnAccount(userId: string, password: string): Promise<void>
}

export interface GetUserByIdBasicRepository {
  getByIdBasic(id: string): Promise<{ id: string; firstName: string; lastName: string } | null>
}

export interface GetCurrentUserAuthRepository {
  getCurrentUserAuth(id: string): Promise<{ id: string; roleName: string | null; isAdmin: boolean } | null>
}

export interface VerifyUserPasswordRepository {
  verifyPassword(userId: string, password: string): Promise<boolean>
}

export interface CountActiveAdminsRepository {
  countActiveAdmins(excludeUserId?: string): Promise<number>
}
