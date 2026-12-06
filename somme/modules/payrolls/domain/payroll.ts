export type PayrollInput = {
  userId: string
  periodStart: string
  periodEnd: string
  baseSalary?: number
  hoursWorked?: number
  hourlyRate?: number
  overtimeHours?: number
  overtimeRate?: number
  salesCommissions?: number
  installCommissions?: number
  bonuses?: number
  deductions?: number
  grossPay?: number
  netPay?: number
  type?: string
  status?: string
  description?: string | null
  notes?: string | null
  paymentDate?: string | null
  paymentMethod?: string | null
  paymentBankName?: string | null
  paymentAccountNumber?: string | null
  paymentTransactionRef?: string | null
  paymentCheckNumber?: string | null
  paymentWalletName?: string | null
  paymentWalletNumber?: string | null
  paymentWalletReference?: string | null
  paymentNotes?: string | null
}

export type PayrollUpdateInput = Partial<PayrollInput>

export type PayrollPaymentInput = {
  paymentMethod: string
  paymentDate: string
  bankName?: string | null
  accountNumber?: string | null
  transactionReference?: string | null
  checkNumber?: string | null
  walletName?: string | null
  walletNumber?: string | null
  walletReference?: string | null
  notes?: string | null
}

export function assertValidPayrollInput(input: unknown): asserts input is PayrollInput {
  if (!input || typeof input !== "object") {
    throw new PayrollValidationError("INVALID_INPUT", "Datos invalidos")
  }
  const data = input as Record<string, unknown>
  if (!data.userId || typeof data.userId !== "string" || !data.userId.trim()) {
    throw new PayrollValidationError("INVALID_USER_ID", "El userId es requerido")
  }
  if (!data.periodStart || typeof data.periodStart !== "string") {
    throw new PayrollValidationError("INVALID_PERIOD_START", "El periodStart es requerido")
  }
  if (!data.periodEnd || typeof data.periodEnd !== "string") {
    throw new PayrollValidationError("INVALID_PERIOD_END", "El periodEnd es requerido")
  }
}

export function assertValidPayrollUpdateInput(input: unknown): asserts input is PayrollUpdateInput {
  if (!input || typeof input !== "object") {
    throw new PayrollValidationError("INVALID_INPUT", "Datos invalidos")
  }
}

export function assertValidPayrollPaymentInput(
  input: unknown,
): asserts input is PayrollPaymentInput {
  if (!input || typeof input !== "object") {
    throw new PayrollValidationError("INVALID_INPUT", "Datos invalidos")
  }

  const data = input as Record<string, unknown>
  if (!data.paymentMethod || typeof data.paymentMethod !== "string") {
    throw new PayrollValidationError(
      "INVALID_PAYMENT_METHOD",
      "El metodo de pago es requerido",
    )
  }

  if (!data.paymentDate || typeof data.paymentDate !== "string") {
    throw new PayrollValidationError(
      "INVALID_PAYMENT_DATE",
      "La fecha de pago es requerida",
    )
  }
}

export function calculatePayrollTotals(input: PayrollInput): {
  grossPay: number
  netPay: number
} {
  const baseSalary = input.baseSalary || 0
  const hoursWorked = input.hoursWorked || 0
  const hourlyRate = input.hourlyRate || 0
  const overtimeHours = input.overtimeHours || 0
  const overtimeRate = input.overtimeRate || 0
  const salesCommissions = input.salesCommissions || 0
  const installCommissions = input.installCommissions || 0
  const bonuses = input.bonuses || 0

  const hoursPay = hoursWorked * hourlyRate
  const overtimePay = overtimeHours * overtimeRate

  const grossPay =
    baseSalary +
    hoursPay +
    overtimePay +
    salesCommissions +
    installCommissions +
    bonuses

  const deductions = input.deductions || 0
  const netPay = grossPay - deductions

  return {
    grossPay: Math.round(grossPay * 100) / 100,
    netPay: Math.round(netPay * 100) / 100,
  }
}

export class PayrollValidationError extends Error {
  constructor(public code: string, public message: string) {
    super(message)
    this.name = "PayrollValidationError"
  }
}

export class PayrollNotFoundError extends Error {
  constructor() {
    super("Planilla no encontrada")
    this.name = "PayrollNotFoundError"
  }
}

export class PayrollAlreadyExistsError extends Error {
  constructor() {
    super("Ya existe una planilla para este periodo")
    this.name = "PayrollAlreadyExistsError"
  }
}

export function isPayrollDomainError(error: unknown): error is PayrollValidationError {
  return error instanceof PayrollValidationError
}

export function isPayrollNotFoundError(error: unknown): error is PayrollNotFoundError {
  return error instanceof PayrollNotFoundError
}

export function isPayrollAlreadyExistsError(error: unknown): error is PayrollAlreadyExistsError {
  return error instanceof PayrollAlreadyExistsError
}
