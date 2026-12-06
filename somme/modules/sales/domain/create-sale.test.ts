import { describe, expect, it } from "vitest"
import {
  assertValidCreateSaleInput,
  resolveInitialInstallationStatus,
} from "./create-sale"

const validSale = {
  date: "2026-04-24",
  clientId: "client-1",
  sellerUserId: "seller-1",
  items: [{ productId: "product-1", quantity: 1, price: 10 }],
}

describe("assertValidCreateSaleInput", () => {
  it("accepts a valid sale", () => {
    expect(() => assertValidCreateSaleInput(validSale)).not.toThrow()
  })

  it("requires a date", () => {
    expect(() => assertValidCreateSaleInput({
      ...validSale,
      date: null,
    })).toThrow("La fecha de venta es requerida.")
  })

  it("requires a client id or manual client name", () => {
    expect(() => assertValidCreateSaleInput({
      ...validSale,
      clientId: null,
      clientName: null,
    })).toThrow("Debe especificar un cliente (ID o Nombre).")
  })

  it("requires a seller", () => {
    expect(() => assertValidCreateSaleInput({
      ...validSale,
      sellerUserId: null,
    })).toThrow("El vendedor es requerido.")
  })

  it("requires at least one item", () => {
    expect(() => assertValidCreateSaleInput({
      ...validSale,
      items: [],
    })).toThrow("La venta debe tener al menos un producto.")
  })
})

describe("resolveInitialInstallationStatus", () => {
  it("returns pendiente when installation data is present", () => {
    expect(resolveInitialInstallationStatus({
      installerId: "installer-1",
      installationCost: 0,
      installationDetails: null,
    })).toBe("pendiente")
  })

  it("returns sin_instalacion when no installation data is present", () => {
    expect(resolveInitialInstallationStatus({
      installerId: "none",
      installationCost: 0,
      installationDetails: null,
    })).toBe("sin_instalacion")
  })
})
