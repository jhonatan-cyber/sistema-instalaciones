import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { parseInventoryCsv } from "./inventory-import"

describe("parseInventoryCsv", () => {
  it("parses English or Spanish headers, quoted fields, and optional prices", () => {
    assert.deepEqual(parseInventoryCsv("Código de producto;Sucursal;Stock;Precio de compra;Precio de venta\n\"PR-1\";\"Sucursal, Central\";12;3,50;5,75"), [
      { productCode: "PR-1", branch: "Sucursal, Central", stock: "12", purchasePrice: "3.50", salePrice: "5.75" },
    ])
  })

  it("rejects missing required columns and malformed quoted content", () => {
    assert.throws(() => parseInventoryCsv("Código;Sucursal\nPR-1;Central"), /Faltan columnas requeridas/)
    assert.throws(() => parseInventoryCsv('codigo,sucursal,stock\n"PR-1,Central,12'), /comillas sin cerrar/)
  })
})