import { describe, expect, it } from "vitest"
import { calculateAvailableStock, canFulfillReservation, getReservationExpiry } from "./stock-reservation"

describe("stock reservations", () => {
  it("descuenta reservas sin producir disponibilidad negativa", () => {
    expect(calculateAvailableStock(10, 4)).toBe(6)
    expect(calculateAvailableStock(2, 5)).toBe(0)
  })
  it("valida la disponibilidad solicitada", () => {
    expect(canFulfillReservation(10, 4, 6)).toBe(true)
    expect(canFulfillReservation(10, 4, 7)).toBe(false)
  })
  it("calcula vencimiento configurable", () => {
    expect(getReservationExpiry(new Date("2026-01-01T00:00:00Z"), 30).toISOString()).toBe("2026-01-01T00:30:00.000Z")
  })
})
