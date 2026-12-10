import * as Crypto from "expo-crypto"
import { Directory, File, Paths } from "expo-file-system"
import { Platform } from "react-native"
import { getMobileDatabase } from "../../lib/offline/database"
import { normalizeTechnicalVisitReport, type TechnicalVisitReport } from "./technical-visit-model"

type TechnicalVisitRow = {
  payload_json: string
  sync_status: "pending" | "synced" | "deleted"
}

function parseReport(row: TechnicalVisitRow | null): TechnicalVisitReport | null {
  if (!row) return null
  try {
    const report = normalizeTechnicalVisitReport(JSON.parse(row.payload_json))
    return report ? { ...report, syncStatus: row.sync_status } : null
  } catch {
    return null
  }
}

export async function getTechnicalVisitReports(ownerId: string): Promise<TechnicalVisitReport[]> {
  if (!ownerId) return []
  const database = await getMobileDatabase()
  const rows = await database.getAllAsync<TechnicalVisitRow>(
    `SELECT payload_json, sync_status FROM mobile_technical_visit_reports
    WHERE owner_id = ? AND sync_status != 'deleted' ORDER BY updated_at DESC, created_at DESC`,
    ownerId,
  )

  return rows.map(parseReport).filter((report): report is TechnicalVisitReport => report !== null)
}

export async function getTechnicalVisitReport(ownerId: string, reportId: string): Promise<TechnicalVisitReport | null> {
  if (!ownerId || !reportId) return null
  const database = await getMobileDatabase()
  const row = await database.getFirstAsync<TechnicalVisitRow>(
    `SELECT payload_json, sync_status FROM mobile_technical_visit_reports
    WHERE owner_id = ? AND report_id = ?`,
    ownerId,
    reportId,
  )
  return parseReport(row)
}

export async function saveTechnicalVisitReport(
  ownerId: string,
  report: TechnicalVisitReport,
): Promise<TechnicalVisitReport> {
  if (!ownerId || !report.id) throw new Error("Falta la cuenta o el identificador de la visita.")
  const database = await getMobileDatabase()
  const previous = await getTechnicalVisitReport(ownerId, report.id)
  const savedReport = { ...report, syncStatus: "pending" as const, updatedAt: new Date().toISOString() }

  await database.runAsync(
    `INSERT INTO mobile_technical_visit_reports (owner_id, report_id, payload_json, sync_status, created_at, updated_at)
    VALUES (?, ?, ?, 'pending', ?, ?)
    ON CONFLICT(owner_id, report_id) DO UPDATE SET
      payload_json = excluded.payload_json,
      sync_status = 'pending',
      updated_at = excluded.updated_at`,
    ownerId,
    savedReport.id,
    JSON.stringify(savedReport),
    savedReport.createdAt,
    savedReport.updatedAt,
  )

  if (previous) {
    const retainedPhotos = new Set(savedReport.photos)
    await Promise.all(previous.photos.filter((photo) => !retainedPhotos.has(photo)).map(deleteTechnicalVisitPhoto))
  }
  return savedReport
}

export async function deleteTechnicalVisitReport(ownerId: string, reportId: string): Promise<void> {
  if (!ownerId || !reportId) return
  const report = await getTechnicalVisitReport(ownerId, reportId)
  const database = await getMobileDatabase()
  if (!report) return
  const deletedReport = {
    ...report,
    photos: [],
    syncStatus: "deleted" as const,
    updatedAt: new Date().toISOString(),
  }
  await database.runAsync(
    `UPDATE mobile_technical_visit_reports SET payload_json = ?, sync_status = 'deleted', updated_at = ?
    WHERE owner_id = ? AND report_id = ?`,
    JSON.stringify(deletedReport),
    deletedReport.updatedAt,
    ownerId,
    reportId,
  )
  await Promise.all((report?.photos ?? []).map(deleteTechnicalVisitPhoto))
}

export type PendingTechnicalVisitSyncItem = { report: TechnicalVisitReport; deleted: boolean }

export async function getPendingTechnicalVisitSyncItems(ownerId: string): Promise<PendingTechnicalVisitSyncItem[]> {
  if (!ownerId) return []
  const database = await getMobileDatabase()
  const rows = await database.getAllAsync<TechnicalVisitRow>(
    `SELECT payload_json, sync_status FROM mobile_technical_visit_reports
    WHERE owner_id = ? AND sync_status IN ('pending', 'deleted') ORDER BY updated_at ASC`,
    ownerId,
  )
  return rows.flatMap((row) => {
    const report = parseReport(row)
    return report ? [{ report, deleted: row.sync_status === "deleted" }] : []
  })
}

export async function markTechnicalVisitReportSynced(
  ownerId: string,
  originalReport: TechnicalVisitReport,
  syncedReport: TechnicalVisitReport,
): Promise<void> {
  const database = await getMobileDatabase()
  const previous = await getTechnicalVisitReport(ownerId, originalReport.id)
  if (!previous || previous.updatedAt !== originalReport.updatedAt || previous.syncStatus !== "pending") return

  const savedReport = { ...syncedReport, syncStatus: "synced" as const, updatedAt: previous.updatedAt }
  const result = await database.runAsync(
    `UPDATE mobile_technical_visit_reports SET payload_json = ?, sync_status = 'synced'
    WHERE owner_id = ? AND report_id = ? AND updated_at = ? AND sync_status = 'pending'`,
    JSON.stringify(savedReport),
    ownerId,
    originalReport.id,
    originalReport.updatedAt,
  )
  if (result.changes > 0) {
    const retainedPhotos = new Set(savedReport.photos)
    await Promise.all(previous.photos.filter((photo) => !retainedPhotos.has(photo)).map(deleteTechnicalVisitPhoto))
  }
}

export async function markTechnicalVisitReportDeletedSynced(
  ownerId: string,
  reportId: string,
  expectedUpdatedAt: string,
): Promise<void> {
  const database = await getMobileDatabase()
  await database.runAsync(
    `DELETE FROM mobile_technical_visit_reports
    WHERE owner_id = ? AND report_id = ? AND updated_at = ? AND sync_status = 'deleted'`,
    ownerId,
    reportId,
    expectedUpdatedAt,
  )
}

export async function persistTechnicalVisitPhoto(uri: string, fileName?: string | null): Promise<string> {
  if (Platform.OS === "web") return uri

  const directory = new Directory(Paths.document, "technical-visit-photos")
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true })
  const extension = fileName?.split(".").pop()?.match(/^[a-zA-Z0-9]{1,8}$/)?.[0] ?? "jpg"
  const destination = new File(directory, `${Crypto.randomUUID()}.${extension}`)
  await new File(uri).copy(destination)
  return destination.uri
}

export function deleteTechnicalVisitPhoto(uri: string): void {
  if (Platform.OS === "web") return
  const directoryUri = new Directory(Paths.document, "technical-visit-photos").uri.replace(/\/+$/, "")
  if (!uri.startsWith(`${directoryUri}/`)) return
  try {
    const file = new File(uri)
    if (file.exists) file.delete()
  } catch {
    // Missing or inaccessible files should not block saving the report.
  }
}