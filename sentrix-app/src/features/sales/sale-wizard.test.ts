import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { getSaleWizardStepError } from "./sale-wizard.ts"

describe("sale wizard validation", () => {
  const validInput = {
    branchId: "branch-1",
    clientName: "Ana Pérez",
    selectedProductCount: 1,
    total: 45,
  }

  it("requires a valid branch and client before continuing from the first step", () => {
    assert.equal(getSaleWizardStepError(0, { ...validInput, branchId: "" }), "Selecciona una sucursal válida para la venta.")
    assert.equal(getSaleWizardStepError(0, { ...validInput, branchId: "none" }), "Selecciona una sucursal válida para la venta.")
    assert.equal(getSaleWizardStepError(0, { ...validInput, clientName: "  " }), "Ingresa el nombre del cliente.")
    assert.equal(getSaleWizardStepError(0, validInput), null)
  })

  it("requires priced products before continuing to the sale summary", () => {
    assert.equal(getSaleWizardStepError(1, { ...validInput, selectedProductCount: 0 }), "Agrega al menos un producto a la venta.")
    assert.equal(getSaleWizardStepError(1, { ...validInput, total: 0 }), "Cada producto debe tener un precio válido para registrar la venta.")
    assert.equal(getSaleWizardStepError(1, { ...validInput, total: Number.NaN }), "Cada producto debe tener un precio válido para registrar la venta.")
    assert.equal(getSaleWizardStepError(1, validInput), null)
  })

  it("revalidates required details before registering the sale", () => {
    assert.equal(getSaleWizardStepError(2, { ...validInput, clientName: "" }), "Ingresa el nombre del cliente.")
    assert.equal(getSaleWizardStepError(2, { ...validInput, selectedProductCount: 0 }), "Agrega al menos un producto a la venta.")
    assert.equal(getSaleWizardStepError(2, validInput), null)
  })
})