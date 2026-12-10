export type AttendanceInput = {
  userId: string
  date?: string
  checkIn?: string | null
  checkOut?: string | null
  status?: string
  notes?: string | null
  location?: string | null
  approvedBy?: string | null
}

export type AttendanceListParams = {
  userId?: string
  date?: string
  status?: string
  startDate?: string
  endDate?: string
}

export type AttendanceUpdateInput = {
  checkIn?: string | null
  checkOut?: string | null
  status?: string
  notes?: string | null
  location?: string | null
  approvedBy?: string | null
}

export function assertValidAttendanceInput(input: unknown): asserts input is AttendanceInput {
  if (!input || typeof input !== "object") {
    throw new AttendanceValidationError("INVALID_INPUT", "Datos inválidos")
  }
  const data = input as Record<string, unknown>
  if (!data.userId || typeof data.userId !== "string" || !data.userId.trim()) {
    throw new AttendanceValidationError("INVALID_USER_ID", "El userId es requerido")
  }
}

export function assertValidAttendanceUpdateInput(input: unknown): asserts input is AttendanceUpdateInput {
  if (!input || typeof input !== "object") {
    throw new AttendanceValidationError("INVALID_INPUT", "Datos inválidos")
  }
}

export function assertValidAttendanceListParams(input: unknown): asserts input is AttendanceListParams {
  if (!input || typeof input !== "object") {
    throw new AttendanceValidationError("INVALID_INPUT", "Datos inválidos")
  }
}

export class AttendanceValidationError extends Error {
  constructor(public code: string, public message: string) {
    super(message)
    this.name = "AttendanceValidationError"
  }
}

export class AttendanceNotFoundError extends Error {
  constructor() {
    super("Asistencia no encontrada")
    this.name = "AttendanceNotFoundError"
  }
}

export class AttendanceAlreadyExistsError extends Error {
  constructor() {
    super("Ya existe un registro de asistencia para este usuario en esta fecha")
    this.name = "AttendanceAlreadyExistsError"
  }
}

export class AttendanceUserNotFoundError extends Error {
  constructor() {
    super("User not found")
    this.name = "AttendanceUserNotFoundError"
  }
}

export class AttendanceConflictError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "AttendanceConflictError"
  }
}

export function isAttendanceDomainError(error: unknown): error is AttendanceValidationError {
  return error instanceof AttendanceValidationError
}

export function isAttendanceNotFoundError(error: unknown): error is AttendanceNotFoundError {
  return error instanceof AttendanceNotFoundError
}

export function isAttendanceAlreadyExistsError(error: unknown): error is AttendanceAlreadyExistsError {
  return error instanceof AttendanceAlreadyExistsError
}

export function isAttendanceUserNotFoundError(error: unknown): error is AttendanceUserNotFoundError {
  return error instanceof AttendanceUserNotFoundError
}

export function isAttendanceConflictError(error: unknown): error is AttendanceConflictError {
  return error instanceof AttendanceConflictError
}
