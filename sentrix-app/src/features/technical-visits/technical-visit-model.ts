export const technicalVisitChecklist = [
  { id: "cameraLocations", label: "Ubicación de cámaras y cobertura" },
  { id: "blindSpots", label: "Puntos ciegos identificados" },
  { id: "power", label: "Puntos de energía disponibles" },
  { id: "cabling", label: "Rutas de cableado revisadas" },
  { id: "recorder", label: "Ubicación de grabador y red" },
] as const

export type TechnicalVisitChecklistId = (typeof technicalVisitChecklist)[number]["id"]

export type TechnicalVisitReport = {
  id: string
  date: string
  clientName: string
  clientPhone: string
  location: string
  siteType: string
  measurements: string
  requirements: string
  materials: string
  notes: string
  photos: string[]
  checklist: Record<TechnicalVisitChecklistId, boolean>
  syncStatus?: "pending" | "synced" | "deleted"
  createdAt: string
  updatedAt: string
}

export function createTechnicalVisitReport(id: string, now = new Date().toISOString()): TechnicalVisitReport {
  return {
    id,
    date: now,
    clientName: "",
    clientPhone: "",
    location: "",
    siteType: "",
    measurements: "",
    requirements: "",
    materials: "",
    notes: "",
    photos: [],
    checklist: Object.fromEntries(technicalVisitChecklist.map(({ id: checklistId }) => [checklistId, false])) as Record<TechnicalVisitChecklistId, boolean>,
    syncStatus: "pending",
    createdAt: now,
    updatedAt: now,
  }
}

export function normalizeTechnicalVisitReport(value: unknown): TechnicalVisitReport | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  if (typeof record.id !== "string" || !record.id) return null

  const checklist = Object.fromEntries(technicalVisitChecklist.map(({ id }) => [
    id,
    record.checklist && typeof record.checklist === "object" && !Array.isArray(record.checklist)
      ? (record.checklist as Record<string, unknown>)[id] === true
      : false,
  ])) as Record<TechnicalVisitChecklistId, boolean>
  const now = new Date().toISOString()

  return {
    ...createTechnicalVisitReport(record.id, typeof record.date === "string" ? record.date : now),
    clientName: stringValue(record.clientName),
    clientPhone: stringValue(record.clientPhone),
    location: stringValue(record.location),
    siteType: stringValue(record.siteType),
    measurements: stringValue(record.measurements),
    requirements: stringValue(record.requirements),
    materials: stringValue(record.materials),
    notes: stringValue(record.notes),
    photos: Array.isArray(record.photos) ? record.photos.filter((photo): photo is string => typeof photo === "string") : [],
    checklist,
    syncStatus: record.syncStatus === "synced" || record.syncStatus === "deleted" ? record.syncStatus : "pending",
    createdAt: typeof record.createdAt === "string" ? record.createdAt : now,
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : now,
  }
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : ""
}