import { describe, expect, it } from "vitest"
import { validateInventoryImportRows } from "./inventory-import"

describe("inventory import", () => {
  it("normaliza filas válidas y conserva el número de Excel", () => {
    const result = validateInventoryImportRows([{ productCode: " P-1 ", branch: "Central", stock: "10" }])
    expect(result.errors).toEqual([])
    expect(result.valid[0]).toMatchObject({ productCode: "P-1", stock: 10, rowNumber: 2 })
  })

  it("rechaza stock negativo y filas incompletas", () => {
    const result = validateInventoryImportRows([
      { productCode: "P-1", branch: "Central", stock: -1 },
      { productCode: "", branch: "Central", stock: 2 },
    ])
    expect(result.valid).toEqual([])
    expect(result.errors).toHaveLength(2)
  })

  it("rechaza el mismo producto y sucursal repetidos", () => {
    const result = validateInventoryImportRows([
      { productCode: "P-1", branch: "Central", stock: 1 },
      { productCode: "p-1", branch: "central", stock: 2 },
    ])
    expect(result.valid).toHaveLength(1)
    expect(result.errors[0]).toMatchObject({ rowNumber: 3, message: expect.stringContaining("repetidos") })
  })
})
