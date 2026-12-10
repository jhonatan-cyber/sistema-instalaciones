export type InstallationDisplayStatus =
  | "pendiente"
  | "programada"
  | "en-progreso"
  | "completada"
  | "cancelada"
  | "sin_instalacion"

export const installationStatusFilters: { value: InstallationDisplayStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "pendiente", label: "Pendiente" },
  { value: "programada", label: "Programado" },
  { value: "en-progreso", label: "En progreso" },
  { value: "completada", label: "Completado" },
  { value: "cancelada", label: "Cancelado" },
  { value: "sin_instalacion", label: "Sin instalación" },
]

const statusLabels: Record<InstallationDisplayStatus, string> = {
  pendiente: "Pendiente",
  programada: "Programado",
  "en-progreso": "En progreso",
  completada: "Completado",
  cancelada: "Cancelado",
  sin_instalacion: "Sin instalación",
}

const statusAliases: Record<string, InstallationDisplayStatus> = {
  pendiente: "pendiente",
  programada: "programada",
  "en-progreso": "en-progreso",
  completada: "completada",
  cancelada: "cancelada",
  sin_instalacion: "sin_instalacion",
  pending: "pendiente",
  scheduled: "programada",
  "in-progress": "en-progreso",
  in_progress: "en-progreso",
  completed: "completada",
  cancelled: "cancelada",
}

export function normalizeInstallationStatus(status?: string | null): InstallationDisplayStatus {
  return status ? statusAliases[status.toLowerCase()] ?? "pendiente" : "pendiente"
}

export function getInstallationStatusLabel(status?: string | null): string {
  return statusLabels[normalizeInstallationStatus(status)]
}

export function isInstallationPending(status?: string | null): boolean {
  const normalized = normalizeInstallationStatus(status)
  return normalized === "pendiente" || normalized === "programada" || normalized === "sin_instalacion"
}

export function canRescheduleInstallation(status?: string | null): boolean {
  const normalized = normalizeInstallationStatus(status)
  return normalized !== "en-progreso" && normalized !== "completada"
}

export function getInstallationDateKey(value: unknown): string | null {
  if (typeof value !== "string" && !(value instanceof Date)) return null
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

export function getInstallationCalendarDays(month: Date): (Date | null)[] {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const firstDayOffset = (new Date(year, monthIndex, 1).getDay() + 6) % 7
  const dayCount = new Date(year, monthIndex + 1, 0).getDate()
  const cellCount = Math.ceil((firstDayOffset + dayCount) / 7) * 7

  return Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstDayOffset + 1
    return day > 0 && day <= dayCount ? new Date(year, monthIndex, day) : null
  })
}