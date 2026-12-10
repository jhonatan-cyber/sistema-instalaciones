import { describe, it, expect } from "vitest"
import {
  normalizePurchaseStatus,
  canTransitionTo,
  assertValidTransition,
  canEditPurchase,
  canReceiveStock,
  canCancel,
  canDelete,
  hasStockEffect,
  hasCashEffect,
  getPurchaseStatusLabel,
  getPurchaseStatusVariant,
} from "./purchase-state-machine"
import { PurchaseDomainError } from "./errors"

// ─── normalizePurchaseStatus ─────────────────────────────────────────────────

describe("normalizePurchaseStatus", () => {
  it("maps legacy statuses to new ones", () => {
    expect(normalizePurchaseStatus("pendiente")).toBe("borrador")
    expect(normalizePurchaseStatus("cancelada")).toBe("anulada")
    expect(normalizePurchaseStatus("finalizado")).toBe("pagada")
  })

  it("passes through new statuses unchanged", () => {
    expect(normalizePurchaseStatus("borrador")).toBe("borrador")
    expect(normalizePurchaseStatus("recibida")).toBe("recibida")
    expect(normalizePurchaseStatus("parcial")).toBe("parcial")
    expect(normalizePurchaseStatus("pagada")).toBe("pagada")
    expect(normalizePurchaseStatus("anulada")).toBe("anulada")
  })

  it("defaults to borrador for unknown/null/undefined", () => {
    expect(normalizePurchaseStatus(null)).toBe("borrador")
    expect(normalizePurchaseStatus(undefined)).toBe("borrador")
    expect(normalizePurchaseStatus("unknown")).toBe("borrador")
    expect(normalizePurchaseStatus("")).toBe("borrador")
  })
})

// ─── canTransitionTo ─────────────────────────────────────────────────────────

describe("canTransitionTo", () => {
  it("borrador → recibida | parcial | anulada", () => {
    expect(canTransitionTo("borrador", "recibida")).toBe(true)
    expect(canTransitionTo("borrador", "parcial")).toBe(true)
    expect(canTransitionTo("borrador", "anulada")).toBe(true)
  })

  it("borrador → pagada is NOT allowed", () => {
    expect(canTransitionTo("borrador", "pagada")).toBe(false)
  })

  it("recibida → pagada | anulada", () => {
    expect(canTransitionTo("recibida", "pagada")).toBe(true)
    expect(canTransitionTo("recibida", "anulada")).toBe(true)
  })

  it("recibida → borrador | parcial is NOT allowed", () => {
    expect(canTransitionTo("recibida", "borrador")).toBe(false)
    expect(canTransitionTo("recibida", "parcial")).toBe(false)
  })

  it("parcial → recibida | pagada | anulada", () => {
    expect(canTransitionTo("parcial", "recibida")).toBe(true)
    expect(canTransitionTo("parcial", "pagada")).toBe(false)
    expect(canTransitionTo("parcial", "anulada")).toBe(true)
  })

  it("parcial → borrador is NOT allowed", () => {
    expect(canTransitionTo("parcial", "borrador")).toBe(false)
  })

  it("pagada → nothing (terminal)", () => {
    expect(canTransitionTo("pagada", "borrador")).toBe(false)
    expect(canTransitionTo("pagada", "recibida")).toBe(false)
    expect(canTransitionTo("pagada", "parcial")).toBe(false)
    expect(canTransitionTo("pagada", "anulada")).toBe(false)
  })

  it("anulada → nothing (terminal)", () => {
    expect(canTransitionTo("anulada", "borrador")).toBe(false)
    expect(canTransitionTo("anulada", "recibida")).toBe(false)
    expect(canTransitionTo("anulada", "parcial")).toBe(false)
    expect(canTransitionTo("anulada", "pagada")).toBe(false)
  })

  it("same status is not a transition", () => {
    expect(canTransitionTo("borrador", "borrador")).toBe(false)
    expect(canTransitionTo("recibida", "recibida")).toBe(false)
  })
})

// ─── assertValidTransition ────────────────────────────────────────────────────

describe("assertValidTransition", () => {
  it("does not throw for valid transitions", () => {
    expect(() => assertValidTransition("borrador", "recibida")).not.toThrow()
    expect(() => assertValidTransition("recibida", "pagada")).not.toThrow()
    expect(() => assertValidTransition("recibida", "anulada")).not.toThrow()
  })

  it("does not throw for same status (no-op)", () => {
    expect(() => assertValidTransition("borrador", "borrador")).not.toThrow()
    expect(() => assertValidTransition("recibida", "recibida")).not.toThrow()
  })

  it("does not throw for legacy → new mapping", () => {
    expect(() => assertValidTransition("pendiente", "recibida")).not.toThrow()
    expect(() => assertValidTransition("pendiente", "anulada")).not.toThrow()
  })

  it("throws for invalid transitions", () => {
    expect(() => assertValidTransition("borrador", "pagada")).toThrow(
      PurchaseDomainError,
    )
    expect(() => assertValidTransition("pagada", "borrador")).toThrow(
      PurchaseDomainError,
    )
    expect(() => assertValidTransition("anulada", "recibida")).toThrow(
      PurchaseDomainError,
    )
  })

  it("null/undefined defaults to borrador, so null → recibida is valid", () => {
    expect(() => assertValidTransition(null, "recibida")).not.toThrow()
    expect(() => assertValidTransition(undefined, "anulada")).not.toThrow()
  })
})

// ─── Guard functions ─────────────────────────────────────────────────────────

describe("canEditPurchase", () => {
  it("only borrador can be edited", () => {
    expect(canEditPurchase("borrador")).toBe(true)
    expect(canEditPurchase("pendiente")).toBe(true) // legacy
    expect(canEditPurchase("recibida")).toBe(false)
    expect(canEditPurchase("parcial")).toBe(false)
    expect(canEditPurchase("pagada")).toBe(false)
    expect(canEditPurchase("anulada")).toBe(false)
  })
})

describe("canReceiveStock", () => {
  it("borrador and parcial can receive stock", () => {
    expect(canReceiveStock("borrador")).toBe(true)
    expect(canReceiveStock("parcial")).toBe(true)
  })

  it("recibida, pagada, anulada cannot receive stock", () => {
    expect(canReceiveStock("recibida")).toBe(false)
    expect(canReceiveStock("pagada")).toBe(false)
    expect(canReceiveStock("anulada")).toBe(false)
  })
})

describe("canCancel", () => {
  it("borrador, recibida, parcial can be cancelled", () => {
    expect(canCancel("borrador")).toBe(true)
    expect(canCancel("recibida")).toBe(true)
    expect(canCancel("parcial")).toBe(true)
  })

  it("pagada and anulada cannot be cancelled", () => {
    expect(canCancel("pagada")).toBe(false)
    expect(canCancel("anulada")).toBe(false)
  })
})

describe("canDelete", () => {
  it("only borrador and anulada can be deleted", () => {
    expect(canDelete("borrador")).toBe(true)
    expect(canDelete("anulada")).toBe(true)
  })

  it("recibida, parcial, pagada cannot be deleted", () => {
    expect(canDelete("recibida")).toBe(false)
    expect(canDelete("parcial")).toBe(false)
    expect(canDelete("pagada")).toBe(false)
  })
})

describe("hasStockEffect / hasCashEffect", () => {
  it("borrador has no effects", () => {
    expect(hasStockEffect("borrador")).toBe(false)
    expect(hasCashEffect("borrador")).toBe(false)
  })

  it("recibida, parcial, pagada have both effects", () => {
    for (const status of ["recibida", "parcial", "pagada"]) {
      expect(hasStockEffect(status)).toBe(true)
    }
    expect(hasCashEffect("recibida")).toBe(false)
    expect(hasCashEffect("parcial")).toBe(false)
    expect(hasCashEffect("pagada")).toBe(true)
  })

  it("anulada has no effects (reversed)", () => {
    expect(hasStockEffect("anulada")).toBe(false)
    expect(hasCashEffect("anulada")).toBe(false)
  })
})

// ─── Label and variant ────────────────────────────────────────────────────────

describe("getPurchaseStatusLabel", () => {
  it("returns correct labels", () => {
    expect(getPurchaseStatusLabel("borrador")).toBe("Borrador")
    expect(getPurchaseStatusLabel("recibida")).toBe("Recibida")
    expect(getPurchaseStatusLabel("parcial")).toBe("Parcial")
    expect(getPurchaseStatusLabel("pagada")).toBe("Pagada")
    expect(getPurchaseStatusLabel("anulada")).toBe("Anulada")
    expect(getPurchaseStatusLabel("pendiente")).toBe("Borrador")
    expect(getPurchaseStatusLabel("cancelada")).toBe("Anulada")
    expect(getPurchaseStatusLabel(null)).toBe("Borrador")
  })
})

describe("getPurchaseStatusVariant", () => {
  it("returns correct variants", () => {
    expect(getPurchaseStatusVariant("borrador")).toBe("outline")
    expect(getPurchaseStatusVariant("recibida")).toBe("default")
    expect(getPurchaseStatusVariant("parcial")).toBe("secondary")
    expect(getPurchaseStatusVariant("pagada")).toBe("default")
    expect(getPurchaseStatusVariant("anulada")).toBe("destructive")
  })
})
