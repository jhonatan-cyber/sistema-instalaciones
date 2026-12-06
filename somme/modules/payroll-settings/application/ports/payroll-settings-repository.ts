import type {
  PayrollSettingsInput,
  PayrollSettingsUpdateInput,
} from "../../domain/payroll-settings"

export interface PayrollSettingsUserResponse {
  id: string
  firstName: string
  lastName: string
  email: string | null
}

export interface PayrollSettingsResponse {
  id: string
  userId: string
  user?: PayrollSettingsUserResponse
  salaryType: string
  baseSalary: number
  hourlyRate: number
  standardHoursPerDay: number
  standardDaysPerWeek: number
  overtimeEnabled: boolean
  overtimeMultiplier: number
  salesCommissionRate: number
  installCommissionRate: number
  taxRate: number
  socialSecurityRate: number
  transportAllowance: number
  foodAllowance: number
  createdAt: string
  updatedAt: string
}

export interface GetPayrollSettingsRepository {
  getByUserId(userId: string): Promise<PayrollSettingsResponse | null>
}

export interface CreatePayrollSettingsRepository {
  create(input: PayrollSettingsInput): Promise<PayrollSettingsResponse>
}

export interface UpdatePayrollSettingsRepository {
  update(
    userId: string,
    input: PayrollSettingsUpdateInput,
  ): Promise<PayrollSettingsResponse>
}