export type UserInput = {
  ci: string
  firstName: string
  lastName: string
  email: string
  phone?: string | null
  roleId?: string | null
  branchId?: string | null
  address?: string | null
  image?: string | null
  status?: string
  password?: string
}

export type UserProfileUpdateInput = {
  ci?: string | null
  firstName: string
  lastName: string
  email: string
  phone?: string | null
  address?: string | null
}

export interface UserSettings {
  appearance: {
    theme: "light" | "dark" | "system"
    fontSize: "small" | "medium" | "large" | "extra-large"
    sidebarCollapsed: boolean
    compactMode: boolean
    animationsEnabled: boolean
    highContrast: boolean
    layoutDensity: "compact" | "comfortable" | "spacious"
  }
  notifications: {
    desktopEnabled: boolean
    desktopSound: boolean
    desktopPosition: "top-right" | "top-left" | "bottom-right" | "bottom-left"
    desktopDuration: number
    emailEnabled: boolean
    emailDigest: "realtime" | "daily" | "weekly" | "never"
    pushEnabled: boolean
    pushQuietHours: boolean
    pushQuietStart: string
    pushQuietEnd: string
    types: {
      sales: boolean
      purchases: boolean
      inventory: boolean
      clients: boolean
      reports: boolean
      system: boolean
      security: boolean
    }
  }
  languageRegion: {
    language: string
    dateFormat: string
    timeFormat: "24h" | "12h"
    firstDayOfWeek: string
    timezone: string
    currency: string
    numberFormat: string
    autoDetectLanguage: boolean
    translateContent: boolean
    showFlags: boolean
  }
  privacy: {
    twoFactorEnabled: boolean
    sessionTimeout: number
    requirePasswordChange: boolean
    passwordChangeDays: number
    profileVisibility: "public" | "private" | "team"
    showEmail: boolean
    showPhone: boolean
    dataSharing: boolean
    loginNotifications: boolean
    suspiciousActivityAlert: boolean
    sessionManagement: boolean
    dataExport: boolean
    accountDeletion: boolean
    dataRetention: number
  }
}

export type UserPrivacySettings = UserSettings["privacy"]

export interface UserSettingsUpdate {
  appearance?: Partial<UserSettings["appearance"]>
  notifications?: Partial<UserSettings["notifications"]>
  languageRegion?: Partial<UserSettings["languageRegion"]>
  privacy?: Partial<UserSettings["privacy"]>
}

export interface UserDataExport {
  profile: Record<string, unknown>
  security: Record<string, unknown>
  data: Record<string, unknown>
  exportInfo: Record<string, unknown>
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  appearance: {
    theme: "system",
    fontSize: "medium",
    sidebarCollapsed: false,
    compactMode: false,
    animationsEnabled: true,
    highContrast: false,
    layoutDensity: "comfortable",
  },
  notifications: {
    desktopEnabled: true,
    desktopSound: true,
    desktopPosition: "top-right",
    desktopDuration: 5,
    emailEnabled: true,
    emailDigest: "realtime",
    pushEnabled: false,
    pushQuietHours: false,
    pushQuietStart: "22:00",
    pushQuietEnd: "08:00",
    types: {
      sales: true,
      purchases: true,
      inventory: true,
      clients: false,
      reports: false,
      system: true,
      security: true,
    },
  },
  languageRegion: {
    language: "es-BO",
    dateFormat: "dd/MM/yyyy",
    timeFormat: "24h",
    firstDayOfWeek: "1",
    timezone: "America/La_Paz",
    currency: "BOB",
    numberFormat: "es-BO",
    autoDetectLanguage: true,
    translateContent: false,
    showFlags: true,
  },
  privacy: {
    twoFactorEnabled: false,
    sessionTimeout: 30,
    requirePasswordChange: false,
    passwordChangeDays: 90,
    profileVisibility: "team",
    showEmail: false,
    showPhone: false,
    dataSharing: false,
    loginNotifications: true,
    suspiciousActivityAlert: true,
    sessionManagement: true,
    dataExport: true,
    accountDeletion: false,
    dataRetention: 365,
  },
}

export function assertValidUserInput(
  input: unknown,
): asserts input is UserInput {
  if (input && typeof input === "object" && "password" in input) {
    const password = (input as { password?: unknown }).password;
    if (
      password !== undefined &&
      (typeof password !== "string" ||
        !/^(?=.*[A-Za-z])(?=.*\d).{10,}$/.test(password))
    )
      throw new UserValidationError(
        "INVALID_PASSWORD",
        "La contraseña debe tener al menos 10 caracteres, letras y números",
      );
  }
  if (!input || typeof input !== "object") {
    throw new UserValidationError("INVALID_INPUT", "Datos invalidos")
  }
  const data = input as Record<string, unknown>
  if (!data.ci || typeof data.ci !== "string" || !data.ci.trim()) {
    throw new UserValidationError("INVALID_CI", "El CI es requerido")
  }
  if (
    !data.firstName ||
    typeof data.firstName !== "string" ||
    !data.firstName.trim()
  ) {
    throw new UserValidationError("INVALID_FIRST_NAME", "El nombre es requerido")
  }
  if (
    !data.lastName ||
    typeof data.lastName !== "string" ||
    !data.lastName.trim()
  ) {
    throw new UserValidationError("INVALID_LAST_NAME", "El apellido es requerido")
  }
  if (!data.email || typeof data.email !== "string" || !data.email.trim()) {
    throw new UserValidationError("INVALID_EMAIL", "El email es requerido")
  }
}

export function assertValidUserUpdateInput(
  input: unknown,
): asserts input is Partial<UserInput> {
  if (input && typeof input === "object" && "password" in input) {
    const password = (input as { password?: unknown }).password;
    if (
      password !== undefined &&
      (typeof password !== "string" ||
        !/^(?=.*[A-Za-z])(?=.*\d).{10,}$/.test(password))
    ) {
      throw new UserValidationError(
        "INVALID_PASSWORD",
        "La contraseña debe tener al menos 10 caracteres, letras y números",
      );
    }
  }
  if (!input || typeof input !== "object") {
    throw new UserValidationError("INVALID_INPUT", "Datos invalidos")
  }
}

export function assertValidUserProfileUpdateInput(
  input: unknown,
): asserts input is UserProfileUpdateInput {
  if (!input || typeof input !== "object") {
    throw new UserValidationError("INVALID_INPUT", "Datos invalidos")
  }
  const data = input as Record<string, unknown>
  if (
    !data.firstName ||
    typeof data.firstName !== "string" ||
    !data.firstName.trim()
  ) {
    throw new UserValidationError("INVALID_FIRST_NAME", "El nombre es requerido")
  }
  if (
    !data.lastName ||
    typeof data.lastName !== "string" ||
    !data.lastName.trim()
  ) {
    throw new UserValidationError("INVALID_LAST_NAME", "El apellido es requerido")
  }
  if (!data.email || typeof data.email !== "string" || !data.email.trim()) {
    throw new UserValidationError("INVALID_EMAIL", "El email es requerido")
  }
}

export class UserValidationError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message)
    this.name = "UserValidationError"
  }
}

export class UserNotFoundError extends Error {
  constructor() {
    super("Usuario no encontrado")
    this.name = "UserNotFoundError"
  }
}

export class UserAlreadyExistsError extends Error {
  constructor() {
    super("Ya existe un usuario con ese CI o Email")
    this.name = "UserAlreadyExistsError"
  }
}

export class UserInvalidPasswordError extends Error {
  constructor(message = "La contrasena actual es incorrecta") {
    super(message)
    this.name = "UserInvalidPasswordError"
  }
}

export function isUserDomainError(error: unknown): error is UserValidationError {
  return error instanceof UserValidationError
}

export function isUserNotFoundError(error: unknown): error is UserNotFoundError {
  return error instanceof UserNotFoundError
}

export function isUserAlreadyExistsError(error: unknown): error is UserAlreadyExistsError {
  return error instanceof UserAlreadyExistsError
}

export function isUserInvalidPasswordError(error: unknown): error is UserInvalidPasswordError {
  return error instanceof UserInvalidPasswordError
}
