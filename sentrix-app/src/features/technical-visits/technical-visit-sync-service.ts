import { Platform } from "react-native"
import {
  createMobileInstallation,
  deleteMobileInstallation,
  uploadMobileInstallationPhoto,
} from "../../lib/mobile-api"
import {
  getPendingTechnicalVisitSyncItems,
  markTechnicalVisitReportDeletedSynced,
  markTechnicalVisitReportSynced,
} from "./technical-visit-store"
import { syncTechnicalVisitQueue } from "./technical-visit-sync"

export async function syncTechnicalVisitReports(ownerId: string, token: string): Promise<number> {
  if (!ownerId || !token) return 0
  const pending = await getPendingTechnicalVisitSyncItems(ownerId)
  return syncTechnicalVisitQueue(pending, {
    uploadPhoto: async (uri, installationId) => {
      const localName = uri.split(/[/?#]/).pop() ?? ""
      const fileName = /^[a-zA-Z0-9._-]+$/.test(localName) ? localName : "visita.jpg"
      const extension = fileName.split(".").pop()?.toLowerCase() ?? "jpg"
      const contentType = ({
        avif: "image/avif",
        gif: "image/gif",
        heic: "image/heic",
        heif: "image/heif",
        jpeg: "image/jpeg",
        jpg: "image/jpeg",
        png: "image/png",
        svg: "image/svg+xml",
        webp: "image/webp",
      } as Record<string, string>)[extension] ?? "image/jpeg"
      const formData = new FormData()
      if (Platform.OS === "web") {
        const image = await (await fetch(uri)).blob()
        formData.append("file", image.type ? image : image.slice(0, image.size, contentType), fileName)
      } else {
        formData.append("file", { uri, name: fileName, type: contentType } as unknown as Blob)
      }
      formData.append("installationId", installationId)
      formData.append("clientName", "Visita técnica")
      formData.append("type", "visita-tecnica")
      const uploaded = await uploadMobileInstallationPhoto(token, formData)
      return uploaded.url
    },
    upsert: async (installation) => {
      await createMobileInstallation(token, installation)
    },
    deleteReport: async (reportId) => {
      await deleteMobileInstallation(token, reportId)
    },
    markSynced: (original, synced) => markTechnicalVisitReportSynced(ownerId, original, synced),
    markDeleted: (reportId, updatedAt) =>
      markTechnicalVisitReportDeletedSynced(ownerId, reportId, updatedAt),
  })
}