import { strict as assert } from "node:assert"
import { describe, it } from "node:test"
import { buildMobileModuleMutation } from "./module-mutations"
import {
  canRescheduleInstallation,
  getInstallationCalendarDays,
  getInstallationDateKey,
  getInstallationStatusLabel,
  isInstallationPending,
  normalizeInstallationStatus,
} from "./installations-view-model"

describe("installations view model", () => {
  it("normalizes legacy statuses to the admin vocabulary", () => {
    assert.equal(normalizeInstallationStatus("in-progress"), "en-progreso")
    assert.equal(getInstallationStatusLabel("completed"), "Completado")
    assert.equal(normalizeInstallationStatus("unknown"), "pendiente")
  })

  it("keeps the admin transition and reschedule rules", () => {
    assert.equal(isInstallationPending("scheduled"), true)
    assert.equal(canRescheduleInstallation("cancelada"), true)
    assert.equal(canRescheduleInstallation("en-progreso"), false)
    assert.equal(canRescheduleInstallation("completed"), false)
  })

  it("builds a Monday-first calendar grid and local date keys", () => {
    const days = getInstallationCalendarDays(new Date(2026, 1, 1))
    assert.equal(days.length, 35)
    assert.equal(days[0], null)
    assert.equal(days[6]?.getDate(), 1)
    assert.equal(getInstallationDateKey(new Date(2026, 1, 7)), "2026-02-07")
    assert.equal(getInstallationDateKey("not-a-date"), null)
  })

  it("matches normal installation reschedules by sale id", () => {
    const mutation = buildMobileModuleMutation("installations", "create", "installation-1", {
      serviceType: "installation",
      clientName: "Cliente de prueba",
      saleId: "sale-1",
      scheduledAt: "2026-03-20",
      timeStart: "10:00",
      kits: "[]",
      installerIds: "",
      extraChargesApplicable: "false",
    })

    assert.equal(mutation.path, "/api/installations")
    assert.equal(mutation.method, "POST")
    assert.equal(mutation.body.id, undefined)
    assert.equal(mutation.body.saleId, "sale-1")
    assert.equal(mutation.body.extraChargesApplicable, false)
  })

  it("uses the installation id to reschedule a technical visit", () => {
    const mutation = buildMobileModuleMutation("installations", "create", "visit-1", {
      serviceType: "technical_visit",
      clientName: "Cliente de prueba",
      scheduledAt: "2026-03-20",
      timeStart: "10:00",
      kits: "[]",
      installerIds: "",
    })

    assert.equal(mutation.body.id, "visit-1")
  })
})