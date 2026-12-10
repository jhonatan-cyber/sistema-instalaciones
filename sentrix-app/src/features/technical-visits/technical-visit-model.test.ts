import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  createTechnicalVisitReport,
  normalizeTechnicalVisitReport,
  technicalVisitChecklist,
} from "./technical-visit-model"

describe("technical visit reports", () => {
  it("starts with every site-survey checklist item incomplete", () => {
    const report = createTechnicalVisitReport("visit-1", "2026-12-08T12:00:00.000Z")

    assert.equal(Object.keys(report.checklist).length, technicalVisitChecklist.length)
    assert.equal(Object.values(report.checklist).every((completed) => !completed), true)
  })

  it("normalizes incomplete stored data without losing valid checklist progress", () => {
    const report = normalizeTechnicalVisitReport({
      id: "visit-2",
      clientName: "  Ana Pérez  ",
      checklist: { cameraLocations: true, power: "yes" },
      photos: ["file:///visit.jpg", 4],
    })

    assert.equal(report?.clientName, "  Ana Pérez  ")
    assert.equal(report?.checklist.cameraLocations, true)
    assert.equal(report?.checklist.power, false)
    assert.deepEqual(report?.photos, ["file:///visit.jpg"])
    assert.equal(normalizeTechnicalVisitReport({ clientName: "Missing ID" }), null)
  })
})