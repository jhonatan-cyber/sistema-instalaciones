import { describe, expect, it } from "vitest"
import {
  validateInstallationInput,
  canTransitionToStatus,
  isInstallationOverdue,
  calculateInstallationDuration,
  calculateKitTotal,
  validateUpdateInstallationInput,
  canCancelInstallation,
  parseInstallationStatus,
} from "./InstallationDomainService"

describe("InstallationDomainService", () => {
  describe("validateInstallationInput", () => {
    const validInput = {
      scheduledAt: "2026-06-01T10:00:00Z",
      clientName: "Juan Perez",
    }

    it("accepts valid input", () => {
      expect(validateInstallationInput(validInput).valid).toBe(true)
    })

    it("requires scheduledAt", () => {
      expect(validateInstallationInput({}).valid).toBe(false)
    })

    it("requires clientName", () => {
      expect(validateInstallationInput({ scheduledAt: "2026-06-01T10:00:00Z" }).valid).toBe(false)
    })

    it("rejects invalid date", () => {
      expect(validateInstallationInput({
        scheduledAt: "not-a-date",
        clientName: "Juan",
      }).valid).toBe(false)
    })
  })

  describe("canTransitionToStatus", () => {
    it("allows pending → en-progreso", () => {
      expect(canTransitionToStatus("pendiente", "en-progreso")).toBe(true)
    })

    it("allows en-progreso → completada", () => {
      expect(canTransitionToStatus("en-progreso", "completada")).toBe(true)
    })

    it("blocks transition from cancelada", () => {
      expect(canTransitionToStatus("cancelada", "pendiente")).toBe(false)
    })

    it("blocks completed → en-progreso", () => {
      expect(canTransitionToStatus("completada", "en-progreso")).toBe(false)
    })

    it("allows completed → cancelada", () => {
      expect(canTransitionToStatus("completada", "cancelada")).toBe(true)
    })
  })

  describe("isInstallationOverdue", () => {
    it("detects overdue pending installation", () => {
      const past = new Date()
      past.setHours(past.getHours() - 1)
      expect(isInstallationOverdue(past.toISOString(), "pendiente")).toBe(true)
    })

    it("completed installation is never overdue", () => {
      const past = new Date()
      past.setHours(past.getHours() - 1)
      expect(isInstallationOverdue(past.toISOString(), "completada")).toBe(false)
    })

    it("future installation is not overdue", () => {
      const future = new Date()
      future.setDate(future.getDate() + 1)
      expect(isInstallationOverdue(future.toISOString(), "pendiente")).toBe(false)
    })
  })

  describe("calculateInstallationDuration", () => {
    it("calculates hours between start and end", () => {
      const duration = calculateInstallationDuration(
        "2026-01-01T08:00:00",
        "2026-01-01T12:00:00",
      )
      expect(duration).toBe(4)
    })

    it("returns null for missing times", () => {
      expect(calculateInstallationDuration(null, null)).toBeNull()
    })

    it("returns 0 when end before start", () => {
      const duration = calculateInstallationDuration(
        "2026-01-01T12:00:00",
        "2026-01-01T08:00:00",
      )
      expect(duration).toBe(0)
    })
  })

  describe("calculateKitTotal", () => {
    it("calculates from kits", () => {
      expect(calculateKitTotal([
        { quantity: 2, unitPrice: 100 },
        { quantity: 1, unitPrice: 50 },
      ])).toBe(250)
    })

    it("returns 0 for empty", () => {
      expect(calculateKitTotal([])).toBe(0)
    })
  })

  describe("validateUpdateInstallationInput", () => {
    it("accepts valid status", () => {
      expect(validateUpdateInstallationInput({ status: "completada" }).valid).toBe(true)
    })

    it("rejects invalid status", () => {
      expect(validateUpdateInstallationInput({ status: "invalid" }).valid).toBe(false)
    })

    it("accepts empty input", () => {
      expect(validateUpdateInstallationInput({}).valid).toBe(true)
    })
  })

  describe("canCancelInstallation", () => {
    it("allows cancel when pending", () => {
      expect(canCancelInstallation("pendiente")).toBe(true)
    })

    it("blocks cancel when completed", () => {
      expect(canCancelInstallation("completada")).toBe(false)
    })

    it("blocks cancel when already cancelled", () => {
      expect(canCancelInstallation("cancelada")).toBe(false)
    })
  })

  describe("parseInstallationStatus", () => {
    it("parses valid status", () => {
      expect(parseInstallationStatus("pendiente")).toBe("pendiente")
    })

    it("returns undefined for 'all'", () => {
      expect(parseInstallationStatus("all")).toBeUndefined()
    })

    it("returns undefined for null", () => {
      expect(parseInstallationStatus(null)).toBeUndefined()
    })

    it("returns undefined for invalid", () => {
      expect(parseInstallationStatus("invalid")).toBeUndefined()
    })
  })
})
