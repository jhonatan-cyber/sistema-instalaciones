import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { getMovementSourceLabel } from "./kardex-view-model"

describe("getMovementSourceLabel", () => {
  it("distinguishes sales from stock entries", () => {
    assert.equal(getMovementSourceLabel("venta"), "Venta")
    assert.equal(getMovementSourceLabel("compra"), "Compra")
  })

  it("matches the backend labels for other movement sources", () => {
    assert.equal(getMovementSourceLabel("transferencia"), "Transferencia")
    assert.equal(getMovementSourceLabel("ajuste"), "Ajuste manual")
    assert.equal(getMovementSourceLabel("devolucion"), "Devolución")
    assert.equal(getMovementSourceLabel("retiro"), "Retiro")
    assert.equal(getMovementSourceLabel("otro"), "Otro")
  })
})