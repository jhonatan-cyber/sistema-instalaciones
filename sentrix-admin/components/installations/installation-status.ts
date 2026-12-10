/**
 * Vocabulario de estados de instalación unificado.
 *
 * El dominio define 4 estados canónicos en español: pendiente, en-progreso,
 * completada, cancelada. La UI además distingue programada (estado previo a
 * pendiente, legacy del módulo de ventas) y sin_instalacion.
 *
 * Históricamente convivieron 3 vocabularios:
 *  - Español del dominio: pendiente | en-progreso | completada | cancelada
 *  - Inglés legado (Sale.installationStatus del módulo de ventas):
 *    pending | scheduled | in-progress | completed | cancelled
 *  - Especiales: sin_instalacion | programada
 *
 * Todo el código de UI debe pasar por normalizeInstallationStatus() y usar
 * estos helpers — nunca comparar strings de estado literalmente.
 */
import {
  AlertCircle,
  CalendarDays,
  CheckCircle,
  Clock,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/** Estados de visualización canónicos (vocabulario español del dominio). */
export type InstallationDisplayStatus =
  | "pendiente"
  | "programada"
  | "en-progreso"
  | "completada"
  | "cancelada"
  | "sin_instalacion";

const STATUS_ALIASES: Record<string, InstallationDisplayStatus> = {
  // Español canónico
  pendiente: "pendiente",
  programada: "programada",
  "en-progreso": "en-progreso",
  completada: "completada",
  cancelada: "cancelada",
  sin_instalacion: "sin_instalacion",
  // Inglés legado (Sale.installationStatus del módulo de ventas)
  pending: "pendiente",
  scheduled: "programada",
  "in-progress": "en-progreso",
  completed: "completada",
  cancelled: "cancelada",
  // Variante con guion bajo que aparecía en el statusConfig de [id]/page.tsx
  in_progress: "en-progreso",
};

/** Normaliza cualquier valor de estado (inglés, legacy, null) al vocabulario español. */
export function normalizeInstallationStatus(
  status?: string | null,
): InstallationDisplayStatus {
  if (!status) return "pendiente";
  return STATUS_ALIASES[status.toLowerCase()] ?? "pendiente";
}

export const INSTALLATION_STATUS_LABELS: Record<InstallationDisplayStatus, string> = {
  pendiente: "Pendiente",
  programada: "Programado",
  "en-progreso": "En progreso",
  completada: "Completado",
  cancelada: "Cancelado",
  sin_instalacion: "Sin instalación",
};

export const INSTALLATION_STATUS_ICONS: Record<InstallationDisplayStatus, LucideIcon> = {
  pendiente: Clock,
  programada: CalendarDays,
  "en-progreso": Wrench,
  completada: CheckCircle,
  cancelada: AlertCircle,
  sin_instalacion: Clock,
};

export const INSTALLATION_STATUS_COLORS: Record<InstallationDisplayStatus, string> = {
  pendiente: "bg-yellow-100 text-yellow-800 border-yellow-200",
  programada: "bg-blue-100 text-blue-800 border-blue-200",
  "en-progreso": "bg-orange-100 text-orange-800 border-orange-200",
  completada: "bg-green-100 text-green-800 border-green-200",
  cancelada: "bg-red-100 text-red-800 border-red-200",
  sin_instalacion: "bg-gray-100 text-gray-800 border-gray-200",
};

export function getInstallationStatusLabel(status?: string | null): string {
  return INSTALLATION_STATUS_LABELS[normalizeInstallationStatus(status)];
}

/** Devuelve el componente de icono; el caller decide el tamaño (h-3, h-3.5...). */
export function getInstallationStatusIcon(status?: string | null): LucideIcon {
  return INSTALLATION_STATUS_ICONS[normalizeInstallationStatus(status)];
}

export function getInstallationStatusColor(status?: string | null): string {
  return INSTALLATION_STATUS_COLORS[normalizeInstallationStatus(status)];
}

/** ¿Pendiente / programada / sin instalación? (estados previos a iniciar). */
export function isInstallationPendingLike(status?: string | null): boolean {
  const s = normalizeInstallationStatus(status);
  return s === "pendiente" || s === "programada" || s === "sin_instalacion";
}

/** ¿Pendiente o sin instalación? (excluye programada — usado en stats/detalle). */
export function isInstallationInfoPending(status?: string | null): boolean {
  const s = normalizeInstallationStatus(status);
  return s === "pendiente" || s === "sin_instalacion";
}

export function isInstallationInProgress(status?: string | null): boolean {
  return normalizeInstallationStatus(status) === "en-progreso";
}

/** ¿Completada o cancelada? (estados terminales). */
export function isInstallationTerminal(status?: string | null): boolean {
  const s = normalizeInstallationStatus(status);
  return s === "completada" || s === "cancelada";
}

/** ¿Se puede reprogramar? Todo excepto en-progreso y completada (coincide con la UI actual). */
export function canRescheduleInstallation(status?: string | null): boolean {
  const s = normalizeInstallationStatus(status);
  return s !== "en-progreso" && s !== "completada";
}
