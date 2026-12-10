import { describe, expect, it } from "vitest"
import { parseUpdateInstallationInput } from "./installation"

describe("parseUpdateInstallationInput", () => {
  it("parses order service contract fields (workToDo, extraCharges)", () => {
    const input = parseUpdateInstallationInput({
      status: "en-progreso",
      workToDo: "Instalación de cámara 4K",
      extraChargesApplicable: true,
      extraChargesNote: "Material adicional se cobra aparte",
    })

    expect(input.status).toBe("en-progreso")
    expect(input.workToDo).toBe("Instalación de cámara 4K")
    expect(input.extraChargesApplicable).toBe(true)
    expect(input.extraChargesNote).toBe("Material adicional se cobra aparte")
  })

  it("normalizes non-string contract fields to string", () => {
    const input = parseUpdateInstallationInput({
      workToDo: 123,
      extraChargesNote: null,
    })

    expect(input.workToDo).toBe("123")
    expect(input.extraChargesNote).toBeUndefined()
    expect(input.extraChargesApplicable).toBeUndefined()
  })

  it("leaves fields undefined when not provided", () => {
    const input = parseUpdateInstallationInput({ status: "completada" })

    expect(input.workToDo).toBeUndefined()
    expect(input.extraChargesApplicable).toBeUndefined()
    expect(input.extraChargesNote).toBeUndefined()
  })

  it("rejects invalid status while keeping contract fields", () => {
    expect(() =>
      parseUpdateInstallationInput({
        status: "no-existe",
        workToDo: "x",
      }),
    ).toThrow(/Estado invalido/)
  })
})
