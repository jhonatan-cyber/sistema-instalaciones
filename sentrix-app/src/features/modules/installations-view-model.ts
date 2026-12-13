import type { MobileModuleRecord } from "./module-view-model";

export type InstallationDisplayStatus =
  | "pendiente"
  | "programada"
  | "en-progreso"
  | "completada"
  | "cancelada"
  | "sin_instalacion";

export const installationStatusFilters: {
  value: InstallationDisplayStatus | "all";
  label: string;
}[] = [
  { value: "all", label: "Todos" },
  { value: "pendiente", label: "Pendiente" },
  { value: "programada", label: "Programado" },
  { value: "en-progreso", label: "En progreso" },
  { value: "completada", label: "Completado" },
  { value: "cancelada", label: "Cancelado" },
  { value: "sin_instalacion", label: "Sin instalación" },
];

const statusLabels: Record<InstallationDisplayStatus, string> = {
  pendiente: "Pendiente",
  programada: "Programado",
  "en-progreso": "En progreso",
  completada: "Completado",
  cancelada: "Cancelado",
  sin_instalacion: "Sin instalación",
};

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
};

export function normalizeInstallationStatus(
  status?: string | null,
): InstallationDisplayStatus {
  return status
    ? (statusAliases[status.toLowerCase()] ?? "pendiente")
    : "pendiente";
}

export function getInstallationStatusLabel(status?: string | null): string {
  return statusLabels[normalizeInstallationStatus(status)];
}

export function isInstallationPending(status?: string | null): boolean {
  const normalized = normalizeInstallationStatus(status);
  return (
    normalized === "pendiente" ||
    normalized === "programada" ||
    normalized === "sin_instalacion"
  );
}

export function canRescheduleInstallation(status?: string | null): boolean {
  const normalized = normalizeInstallationStatus(status);
  return normalized !== "en-progreso" && normalized !== "completada";
}

export function getInstallationDateKey(value: unknown): string | null {
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function getInstallationCalendarDays(month: Date): (Date | null)[] {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDayOffset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const dayCount = new Date(year, monthIndex + 1, 0).getDate();
  const cellCount = Math.ceil((firstDayOffset + dayCount) / 7) * 7;

  return Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstDayOffset + 1;
    return day > 0 && day <= dayCount ? new Date(year, monthIndex, day) : null;
  });
}

export type InstallationDetailItem = {
  id: string;
  name: string;
  code: string;
  quantity: string;
};

export function getSource(record: MobileModuleRecord): Record<string, unknown> {
  return record.source ?? {};
}

export function getRecordStatus(record: MobileModuleRecord): string {
  const source = getSource(record);
  return getString(source.installationStatus ?? source.status);
}

export function canRescheduleRecord(record: MobileModuleRecord): boolean {
  if (!canRescheduleInstallation(getRecordStatus(record))) return false;
  const source = getSource(record);
  return (
    source.serviceType === "technical_visit" ||
    Boolean(getString(source.saleId))
  );
}

export function getClientName(source: Record<string, unknown>): string {
  return getString(source.clientName) || "Cliente sin nombre";
}

export function getServiceTypeLabel(value: unknown): string {
  if (value === "technical_visit") return "Visita técnica";
  if (value === "maintenance") return "Mantenimiento";
  return "Instalación";
}

export function getString(value: unknown): string {
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "";
}

function getScheduledAt(source: Record<string, unknown>): Date | null {
  const value =
    source.scheduledAt ?? source.installationScheduledAt ?? source.date;
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function getScheduleLabel(source: Record<string, unknown>): string {
  const scheduledAt = getScheduledAt(source);
  const shift = getString(source.shift);
  if (source.serviceType === "technical_visit" && shift) {
    return shift === "morning" ? "08:00 – 12:00" : "14:00 – 18:00";
  }
  const start = getString(source.timeStart);
  const end = getString(source.timeEnd);
  if (start && end) return `${formatTime(start)} – ${formatTime(end)}`;
  if (start) return formatTime(start);
  return scheduledAt ? "Horario por definir" : "Fecha por definir";
}

export function getScheduleDateTimeLabel(
  source: Record<string, unknown>,
): string {
  const scheduledAt = getScheduledAt(source);
  const schedule = getScheduleLabel(source);
  const date = scheduledAt ? formatDate(scheduledAt) : "Fecha por definir";
  if (!scheduledAt && schedule === "Fecha por definir")
    return "Fecha y hora por definir";
  return schedule === "Fecha por definir" ? date : `${date} · ${schedule}`;
}

function formatTime(value: string): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  return match ? `${match[1].padStart(2, "0")}:${match[2]}` : value;
}

export function getInstallerNames(source: Record<string, unknown>): string {
  const installers = Array.isArray(source.installers) ? source.installers : [];
  const names = installers.flatMap((item) => {
    const row = asRecord(item);
    const installer = asRecord(row?.installer) ?? row;
    const name = [
      getString(installer?.firstName),
      getString(installer?.lastName),
    ]
      .filter(Boolean)
      .join(" ");
    return name ? [name] : [];
  });
  return names.join(", ") || getString(source.installerName) || "Sin asignar";
}

export function getVehicleLabel(source: Record<string, unknown>): string {
  const vehicle = asRecord(source.vehicle);
  if (!vehicle) return "Sin vehículo asignado";
  return (
    [vehicle.marca, vehicle.modelo, vehicle.placa]
      .map(getString)
      .filter(Boolean)
      .join(" · ") || "Sin vehículo asignado"
  );
}

export function getDetailListItems(value: unknown): InstallationDetailItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    const row = asRecord(item);
    const nested = asRecord(row?.kit) ?? asRecord(row?.product);
    const name = getString(
      row?.name ?? row?.productName ?? row?.kitName ?? nested?.name,
    );
    if (!name) return [];
    return [
      {
        id:
          getString(row?.id ?? row?.productId ?? row?.kitId) ||
          `${name}-${index}`,
        name,
        code: getString(row?.code ?? nested?.code),
        quantity: getString(row?.quantity),
      },
    ];
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function formatDate(value: Date | null): string {
  if (!value) return "Fecha por definir";
  return capitalize(
    value.toLocaleDateString("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  );
}

export function formatDateTime(value: unknown): string {
  if (typeof value !== "string") return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" });
}

export function parseDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function capitalize(value: string): string {
  return value ? value[0].toLocaleUpperCase("es-ES") + value.slice(1) : value;
}
