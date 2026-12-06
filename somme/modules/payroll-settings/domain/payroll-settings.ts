export type PayrollSettingsInput = {
  userId: string
  salaryType?: string
  baseSalary?: number
  hourlyRate?: number
  standardHoursPerDay?: number
  standardDaysPerWeek?: number
  overtimeEnabled?: boolean
  overtimeMultiplier?: number
  salesCommissionRate?: number
  installCommissionRate?: number
  taxRate?: number
  socialSecurityRate?: number
  transportAllowance?: number
  foodAllowance?: number
}

export type PayrollSettingsUpdateInput = Partial<PayrollSettingsInput>

export function assertValidPayrollSettingsInput(
  input: unknown,
): asserts input is PayrollSettingsInput {
  if (!input || typeof input !== "object") {
    throw new PayrollSettingsValidationError(
      "INVALID_INPUT",
      "Datos inválidos",
    )
  }
  const data = input as Record<string, unknown>
  if (!data.userId || typeof data.userId !== "string" || !data.userId.trim()) {
    throw new PayrollSettingsValidationError(
      "INVALID_USER_ID",
      "El userId es requerido",
    )
  }
}

export function assertValidPayrollSettingsUpdateInput(
  input: unknown,
): asserts input is PayrollSettingsUpdateInput {
  if (!input || typeof input !== "object") {
    throw new PayrollSettingsValidationError(
      "INVALID_INPUT",
      "Datos inválidos",
    )
  }
}

export function getDefaultPayrollSettings(): PayrollSettingsInput {
  return {
    userId: "",
    salaryType: "monthly",
    baseSalary: 0,
    hourlyRate: 0,
    standardHoursPerDay: 8,
    standardDaysPerWeek: 5,
    overtimeEnabled: true,
    overtimeMultiplier: 1.5,
    salesCommissionRate: 0,
    installCommissionRate: 0,
    taxRate: 0,
    socialSecurityRate: 0,
    transportAllowance: 0,
    foodAllowance: 0,
  }
}

export function applyDefaultsToInput(
  input: PayrollSettingsInput,
): PayrollSettingsInput {
  const defaults = getDefaultPayrollSettings()
  return {
    userId: input.userId,
    salaryType: input.salaryType ?? defaults.salaryType,
    baseSalary: input.baseSalary ?? defaults.baseSalary,
    hourlyRate: input.hourlyRate ?? defaults.hourlyRate,
    standardHoursPerDay: input.standardHoursPerDay ?? defaults.standardHoursPerDay,
    standardDaysPerWeek: input.standardDaysPerWeek ?? defaults.standardDaysPerWeek,
    overtimeEnabled: input.overtimeEnabled ?? defaults.overtimeEnabled,
    overtimeMultiplier: input.overtimeMultiplier ?? defaults.overtimeMultiplier,
    salesCommissionRate: input.salesCommissionRate ?? defaults.salesCommissionRate,
    installCommissionRate: input.installCommissionRate ?? defaults.installCommissionRate,
    taxRate: input.taxRate ?? defaults.taxRate,
    socialSecurityRate: input.socialSecurityRate ?? defaults.socialSecurityRate,
    transportAllowance: input.transportAllowance ?? defaults.transportAllowance,
    foodAllowance: input.foodAllowance ?? defaults.foodAllowance,
  }
}

export class PayrollSettingsValidationError extends Error {
  constructor(public code: string, public message: string) {
    super(message)
    this.name = "PayrollSettingsValidationError"
  }
}

export class PayrollSettingsNotFoundError extends Error {
  constructor() {
    super("Configuración de planilla no encontrada")
    this.name = "PayrollSettingsNotFoundError"
  }
}

export class PayrollSettingsAlreadyExistsError extends Error {
  constructor() {
    super("Ya existe configuración de planilla para este usuario. Use PATCH para actualizar.")
    this.name = "PayrollSettingsAlreadyExistsError"
  }
}

export class UserNotFoundError extends Error {
  constructor() {
    super("Usuario no encontrado")
    this.name = "UserNotFoundError"
  }
}

export function isPayrollSettingsDomainError(
  error: unknown,
): error is PayrollSettingsValidationError {
  return error instanceof PayrollSettingsValidationError
}

export function isPayrollSettingsNotFoundError(
  error: unknown,
): error is PayrollSettingsNotFoundError {
  return error instanceof PayrollSettingsNotFoundError
}

export function isPayrollSettingsAlreadyExistsError(
  error: unknown,
): error is PayrollSettingsAlreadyExistsError {
  return error instanceof PayrollSettingsAlreadyExistsError
}

export function isUserNotFoundError(error: unknown): error is UserNotFoundError {
  return error instanceof UserNotFoundError
}