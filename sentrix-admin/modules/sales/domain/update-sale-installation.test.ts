import { describe, expect, it } from "vitest"
import {
  assertValidSaleInstallationStatus,
  buildSaleInstallationStatusUpdate,
  shouldCreateInstallationCommission,
} from "./update-sale-installation"

describe("update sale installation domain", () => {
  it("validates the installation status", () => {
    expect(() => assertValidSaleInstallationStatus("finalizada")).not.toThrow()
    expect(() => assertValidSaleInstallationStatus("bad")).toThrow(
      "Estado de instalación inválido",
    )
  })

  it("builds the installation status update payload", () => {
    const now = new Date("2026-04-24T10:00:00.000Z")

    expect(buildSaleInstallationStatusUpdate("finalizada", now)).toEqual({
      installationStatus: "finalizada",
      installationCompletedAt: now,
    })
  })

  it("decides when an installation commission should be created", () => {
    expect(
      shouldCreateInstallationCommission({
        nextStatus: "finalizada",
        installerId: "installer-1",
        installerCommission: 100,
        existingInstallationCommission: false,
      }),
    ).toBe(true)
  })
})
