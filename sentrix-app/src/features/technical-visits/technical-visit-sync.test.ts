import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { createTechnicalVisitReport } from "./technical-visit-model"
import { buildTechnicalVisitInstallationInput, syncTechnicalVisitQueue } from "./technical-visit-sync"

describe("technical visit synchronization", () => {
  it("uploads local photos before sending and marks the report synced with remote paths", async () => {
    const report = {
      ...createTechnicalVisitReport("visit-1", "2026-12-08T12:00:00.000Z"),
      photos: ["file:///visit.jpg", "/api/uploads/files/warranties/already-uploaded.webp"],
    }
    const calls: string[] = []

    const synced = await syncTechnicalVisitQueue(
      [{ report, deleted: false }],
      {
        uploadPhoto: async (uri) => {
          calls.push(`upload:${uri}`)
          return "/api/uploads/files/warranties/visit.webp"
        },
        upsert: async (installation) => {
          calls.push(`upsert:${installation.id}:${installation.serviceType}:${String(installation.notes)}`)
        },
        deleteReport: async () => { calls.push("delete") },
        markSynced: async (_original, nextReport) => {
          calls.push(`synced:${nextReport.photos.join(",")}`)
        },
        markDeleted: async () => { calls.push("deleted") },
      },
    )

    assert.equal(synced, 1)
    assert.deepEqual(calls, [
      "upload:file:///visit.jpg",
      "upsert:legacy-technical-visit-visit-1:technical_visit:Fotos de visita:\n/api/uploads/files/warranties/visit.webp\n/api/uploads/files/warranties/already-uploaded.webp",
      "synced:/api/uploads/files/warranties/visit.webp,/api/uploads/files/warranties/already-uploaded.webp",
    ])
  })

  it("propagates sync failures without marking the report as synchronized", async () => {
    const report = createTechnicalVisitReport("visit-2")
    let markedSynced = false

    await assert.rejects(
      syncTechnicalVisitQueue(
        [{ report, deleted: false }],
        {
          uploadPhoto: async (uri) => uri,
          upsert: async () => { throw new Error("offline") },
          deleteReport: async () => undefined,
          markSynced: async () => { markedSynced = true },
          markDeleted: async () => undefined,
        },
      ),
      /offline/,
    )
    assert.equal(markedSynced, false)
  })

  it("sends tombstones to the server before removing their local queue entries", async () => {
    const report = createTechnicalVisitReport("visit-3")
    const calls: string[] = []

    await syncTechnicalVisitQueue(
      [{ report, deleted: true }],
      {
        uploadPhoto: async (uri) => uri,
        upsert: async () => { calls.push("upsert") },
        deleteReport: async (id) => { calls.push(`delete:${id}`) },
        markSynced: async () => { calls.push("synced") },
        markDeleted: async (id) => { calls.push(`removed:${id}`) },
      },
    )

    assert.deepEqual(calls, ["delete:legacy-technical-visit-visit-3", "removed:visit-3"])
  })

  it("maps legacy report details to the existing installation fields", () => {
    const report = {
      ...createTechnicalVisitReport("visit-4", "2026-12-08T12:00:00.000Z"),
      clientName: "Ana Pérez",
      location: "Av. Central 123",
      siteType: "Tienda",
      measurements: "8 x 12 m",
      requirements: "Vigilar caja",
      materials: "2 cámaras",
      photos: ["/api/uploads/files/warranties/visit-1.webp"],
      checklist: {
        cameraLocations: true,
        blindSpots: false,
        power: true,
        cabling: false,
        recorder: true,
      },
    }
    const installation = buildTechnicalVisitInstallationInput(report)

    assert.equal(installation.serviceType, "technical_visit")
    assert.equal(installation.id, "legacy-technical-visit-visit-4")
    assert.equal(installation.scheduledAt, report.date)
    assert.equal(installation.clientAddress, "Av. Central 123")
    assert.equal(
      installation.detalles,
      JSON.stringify({ usedProducts: [], warrantyPhotoUrl: "/api/uploads/files/warranties/visit-1.webp" }),
    )
    assert.match(String(installation.technicalDescription), /Tienda/)
    assert.match(String(installation.technicalDiagnosis), /Vigilar caja/)
    assert.match(String(installation.technicalDiagnosis), /Ubicación de cámaras y cobertura/)
    assert.equal(installation.workToDo, "2 cámaras")
  })
})