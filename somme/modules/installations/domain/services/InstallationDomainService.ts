/**
 * InstallationDomainService - Pure domain logic for installation operations
 * NO Prisma imports - framework-agnostic business rules
 */

import type { InstallationStatus, CreateInstallationInput, UpdateInstallationInput } from "../installation"

const ALLOWED_STATUSES: InstallationStatus[] = [
  "pendiente",
  "en-progreso",
  "completada",
  "cancelada",
]

/**
 * Validate installation creation input
 */
export function validateInstallationInput(
  input: unknown,
): { valid: boolean; errors: Array<{ code: string; message: string }> } {
  const errors: Array<{ code: string; message: string }> = []

  if (!input || typeof input !== "object") {
    errors.push({ code: "INVALID_INPUT", message: "Datos inválidos" })
    return { valid: false, errors }
  }

  const data = input as Record<string, unknown>

  if (!data.scheduledAt || typeof data.scheduledAt !== "string") {
    errors.push({ code: "INVALID_SCHEDULED_AT", message: "scheduledAt es requerido" })
  }

  if (!data.clientName || typeof data.clientName !== "string") {
    errors.push({ code: "INVALID_CLIENT_NAME", message: "clientName es requerido" })
  }

  if (data.scheduledAt) {
    const scheduledDate = new Date(data.scheduledAt as string)
    if (Number.isNaN(scheduledDate.getTime())) {
      errors.push({ code: "INVALID_SCHEDULED_AT", message: "scheduledAt inválido" })
    }
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Check if installation status transition is valid
 */
export function canTransitionToStatus(
  currentStatus: InstallationStatus,
  newStatus: InstallationStatus,
): boolean {
  if (currentStatus === "cancelada") {
    return false
  }

  if (currentStatus === "completada") {
    return newStatus === "cancelada"
  }

  return ALLOWED_STATUSES.includes(newStatus)
}

/**
 * Determine if installation is overdue
 */
export function isInstallationOverdue(
  scheduledAt: string | Date,
  status: InstallationStatus,
): boolean {
  if (status === "completada" || status === "cancelada") {
    return false
  }

  const scheduled = new Date(scheduledAt)
  return scheduled < new Date()
}

/**
 * Calculate installation duration in hours
 */
export function calculateInstallationDuration(
  timeStart: string | null | undefined,
  timeEnd: string | null | undefined,
): number | null {
  if (!timeStart || !timeEnd) return null

  const start = new Date(timeStart)
  const end = new Date(timeEnd)

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null
  }

  const diffMs = end.getTime() - start.getTime()
  return Math.max(0, diffMs / (1000 * 60 * 60))
}

/**
 * Calculate total kit cost for installation
 */
export function calculateKitTotal(
  kits: Array<{ quantity?: number; unitPrice?: number }>,
): number {
  return kits.reduce((sum, kit) => {
    const qty = Number(kit.quantity ?? 0)
    const price = Number(kit.unitPrice ?? 0)
    return sum + qty * price
  }, 0)
}

/**
 * Validate update installation input
 */
export function validateUpdateInstallationInput(
  input: unknown,
): { valid: boolean; errors: Array<{ code: string; message: string }> } {
  const errors: Array<{ code: string; message: string }> = []

  if (!input || typeof input !== "object") {
    errors.push({ code: "INVALID_INPUT", message: "Datos inválidos" })
    return { valid: false, errors }
  }

  const data = input as Record<string, unknown>
  const status = data.status

  if (status !== undefined) {
    if (typeof status !== "string") {
      errors.push({ code: "INVALID_STATUS", message: "Estado inválido" })
    } else if (!ALLOWED_STATUSES.includes(status as InstallationStatus)) {
      errors.push({ code: "INVALID_STATUS", message: "Estado inválido" })
    }
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Check if installation can be cancelled
 */
export function canCancelInstallation(status: InstallationStatus): boolean {
  return status !== "completada" && status !== "cancelada"
}

/**
 * Get allowed status values
 */
export function getAllowedInstallationStatuses(): InstallationStatus[] {
  return [...ALLOWED_STATUSES]
}

/**
 * Parse installation status from string
 */
export function parseInstallationStatus(
  status: string | null | undefined,
): InstallationStatus | undefined {
  if (!status || status === "all") return undefined

  const normalized = status.toLowerCase() as InstallationStatus
  if (!ALLOWED_STATUSES.includes(normalized)) {
    return undefined
  }

  return normalized
}
