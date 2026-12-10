import { technicalVisitChecklist, type TechnicalVisitReport } from "./technical-visit-model"

export type TechnicalVisitSyncItem = { report: TechnicalVisitReport; deleted: boolean }

export function legacyTechnicalVisitInstallationId(reportId: string): string {
  return `legacy-technical-visit-${reportId}`
}

export type TechnicalVisitSyncActions = {
  uploadPhoto: (uri: string, installationId: string) => Promise<string>
  upsert: (installation: Record<string, unknown>) => Promise<void>
  deleteReport: (reportId: string) => Promise<void>
  markSynced: (original: TechnicalVisitReport, synced: TechnicalVisitReport) => Promise<void>
  markDeleted: (reportId: string, updatedAt: string) => Promise<void>
}

function isUploadedPhoto(uri: string) {
  return uri.startsWith("/api/uploads/files/warranties/")
}

export function buildTechnicalVisitInstallationInput(report: TechnicalVisitReport): Record<string, unknown> {
  const checklist = technicalVisitChecklist.map(({ id, label }) =>
    `${report.checklist[id] ? "✓" : "–"} ${label}`,
  )
  const technicalDescription = [
    report.siteType.trim() ? `Tipo de sitio: ${report.siteType.trim()}` : "",
    report.measurements.trim() ? `Medidas: ${report.measurements.trim()}` : "",
  ].filter(Boolean).join("\n")
  const technicalDiagnosis = [
    report.requirements.trim() ? `Necesidades: ${report.requirements.trim()}` : "",
    `Checklist de visita:\n${checklist.join("\n")}`,
  ].filter(Boolean).join("\n\n")
  const notes = [
    report.notes.trim(),
    report.photos.length ? `Fotos de visita:\n${report.photos.join("\n")}` : "",
  ].filter(Boolean).join("\n\n")

  return {
    id: legacyTechnicalVisitInstallationId(report.id),
    serviceType: "technical_visit",
    scheduledAt: report.date,
    clientName: report.clientName.trim() || "Cliente no registrado",
    clientPhone: report.clientPhone.trim() || null,
    clientAddress: report.location.trim() || null,
    detalles: JSON.stringify({
      usedProducts: [],
      warrantyPhotoUrl: report.photos[0] ?? null,
    }),
    technicalDescription,
    technicalDiagnosis,
    workToDo: report.materials.trim(),
    notes,
  }
}

export async function syncTechnicalVisitQueue(
  items: TechnicalVisitSyncItem[],
  actions: TechnicalVisitSyncActions,
): Promise<number> {
  let synced = 0
  for (const item of items) {
    if (item.deleted) {
      await actions.deleteReport(legacyTechnicalVisitInstallationId(item.report.id))
      await actions.markDeleted(item.report.id, item.report.updatedAt)
      synced += 1
      continue
    }

    const report = {
      ...item.report,
      photos: await Promise.all(item.report.photos.map((photo) =>
        isUploadedPhoto(photo) ? photo : actions.uploadPhoto(photo, legacyTechnicalVisitInstallationId(item.report.id)),
      )),
    }
    await actions.upsert(buildTechnicalVisitInstallationInput(report))
    await actions.markSynced(item.report, report)
    synced += 1
  }
  return synced
}