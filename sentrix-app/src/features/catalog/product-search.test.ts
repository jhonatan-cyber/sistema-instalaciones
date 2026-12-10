import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { MobileProduct } from "../../types/mobile"
import { getProductSearchSuggestions, matchesProductSearch } from "./product-search"

const products: MobileProduct[] = [
  {
    id: "camera-1",
    name: "Cámara domo",
    code: "CAM-100",
    brand: "Hikvision",
    model: "ColorVu 2MP",
    description: "Visión nocturna",
    category: { id: "category-1", name: "Seguridad" },
    supplier: { name: "Distribuidora Central" },
    stock: 12,
    minimumStock: 2,
    unit: "unidad",
    installerPrice: 150,
    customerPrice: 180,
  },
  {
    id: "camera-2",
    name: "Cámara bala",
    code: "CAM-200",
    brand: "Dahua",
    stock: 4,
    minimumStock: 1,
    installerPrice: 200,
    customerPrice: 240,
  },
]

describe("product search", () => {
  it("matches multiple accent-insensitive terms across hidden product fields", () => {
    assert.equal(matchesProductSearch(products[0], "camara Hikvision nocturna"), true)
    assert.equal(matchesProductSearch(products[0], "Hikvision 180 Seguridad"), true)
    assert.equal(matchesProductSearch(products[0], "150.00"), true)
    assert.equal(matchesProductSearch(products[0], "180,00"), true)
    assert.equal(matchesProductSearch(products[0], "camara Dahua"), false)
  })

  it("suggests the most relevant product matches first", () => {
    assert.deepEqual(getProductSearchSuggestions(products, "camara domo").map(({ id }) => id), ["camera-1"])
    assert.deepEqual(getProductSearchSuggestions(products, "CAM-200").map(({ id }) => id), ["camera-2"])
  })
})