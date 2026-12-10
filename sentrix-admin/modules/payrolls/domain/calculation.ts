/**
 * Payroll Calculation Domain Types
 */

export interface PayrollSettingsConfig {
  salaryType: "monthly" | "hourly" | "daily"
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
}

export interface AttendanceSummary {
  totalDays: number
  daysPresent: number
  daysAbsent: number
  daysLate: number
  daysPermission: number
  daysSickLeave: number
  totalHoursWorked: number
  regularHours: number
  overtimeHours: number
}

export interface PayrollCalculation {
  userId: string
  userName: string
  periodStart: string
  periodEnd: string
  attendanceSummary?: AttendanceSummary
  calculation: {
    salaryType: string
    baseSalary: number
    hourlyRate: number
    regularHours: number
    hoursPay: number
    overtimeHours: number
    overtimeRate: number
    overtimePay: number
    salesCommissions: number
    installCommissions: number
    bonuses: number
    grossPay: number
    deductions: {
      tax: number
      socialSecurity: number
      total: number
    }
    netPay: number
  }
}

export interface PayrollCalculationInput {
  userId: string
  periodStart: string
  periodEnd: string
}

export interface PayrollGenerateInput {
  periodStart: string
  periodEnd: string
  userIds?: string[]
  bonuses?: number
  deductions?: number
}

export interface PayrollGenerateResult {
  userId: string
  userName: string
  periodStart: string
  periodEnd: string
  calculation: {
    baseSalary: number
    hoursWorked: number
    regularHours: number
    overtimeHours: number
    hourlyRate: number
    overtimeRate: number
    hoursPay: number
    overtimePay: number
    salesCommissions: number
    installCommissions: number
    bonuses: number
    grossPay: number
    deductions: {
      tax: number
      socialSecurity: number
      total: number
    }
    netPay: number
  }
}
