export interface CommissionListParams {
  userId?: string
  type?: string
  status?: string
}

export interface CommissionCreateInput {
  userId: string
  saleId: string
  amount: number
  percentage: number
  type: string
  status: string
  date: Date
  installerId: string | null
  installerName: string | null
  installerCommission: number | null
  installationDate: Date | null
  clientName: string | null
  description: string | null
}

export class CommissionDomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = "CommissionDomainError"
  }
}

export class CommissionValidationError extends CommissionDomainError {
  constructor(message: string) {
    super("INVALID_INPUT", message)
    this.name = "CommissionValidationError"
  }
}

export class CommissionSaleNotFoundError extends CommissionDomainError {
  constructor() {
    super("SALE_NOT_FOUND", "Venta no encontrada")
    this.name = "CommissionSaleNotFoundError"
  }
}

export class CommissionUserNotFoundError extends CommissionDomainError {
  constructor() {
    super("USER_NOT_FOUND", "Usuario no encontrado")
    this.name = "CommissionUserNotFoundError"
  }
}

export function isCommissionDomainError(error: unknown): error is CommissionDomainError {
  return error instanceof CommissionDomainError
}

export function parseCommissionCreateInput(input: unknown): CommissionCreateInput {
  if (!input || typeof input !== "object") {
    throw new CommissionValidationError("Faltan datos obligatorios: userId, saleId, amount")
  }

  const data = input as Record<string, unknown>
  const userId = parseRequiredString(data.userId)
  const saleId = parseRequiredString(data.saleId)
  const amount = parsePositiveNumber(data.amount)

  return {
    userId,
    saleId,
    amount,
    percentage: parseNumber(data.percentage, 0) ?? 0,
    type: parseString(data.type) ?? "sale",
    status: parseString(data.status) ?? "pendiente",
    date: parseDate(data.date) ?? new Date(),
    installerId: parseNullableString(data.installerId),
    installerName: parseNullableString(data.installerName),
    installerCommission: parseNullableNumber(data.installerCommission),
    installationDate: parseDate(data.installationDate),
    clientName: parseNullableString(data.clientName),
    description: parseNullableString(data.description),
  }
}

function parseRequiredString(value: unknown): string {
  const parsed = parseString(value)
  if (!parsed) {
    throw new CommissionValidationError("Faltan datos obligatorios: userId, saleId, amount")
  }

  return parsed
}

function parseString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null
  }

  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function parseNullableString(value: unknown): string | null {
  return parseString(value)
}

function parsePositiveNumber(value: unknown): number {
  const parsed = parseNumber(value)
  if (parsed === null || parsed <= 0) {
    throw new CommissionValidationError("Faltan datos obligatorios: userId, saleId, amount")
  }

  return parsed
}

function parseNumber(value: unknown, fallback: number | null = null): number | null {
  if (value === undefined || value === null || value === "") {
    return fallback
  }

  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function parseNullableNumber(value: unknown): number | null {
  return parseNumber(value)
}

function parseDate(value: unknown): Date | null {
  if (value === undefined || value === null || value === "") {
    return null
  }

  const parsed = value instanceof Date ? value : new Date(String(value))
  if (Number.isNaN(parsed.getTime())) {
    return null
  }

  return parsed
}
