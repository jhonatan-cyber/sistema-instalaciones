import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"
import { formatProductRegistrationDate, getProductCategoryLabel, getProductPhotoUri, getProductPhotoUris } from "./product-view-model"

const originalApiUrl = process.env.EXPO_PUBLIC_API_URL

afterEach(() => {
  if (originalApiUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL
  else process.env.EXPO_PUBLIC_API_URL = originalApiUrl
})

describe("formatProductRegistrationDate", () => {
  it("formats registration dates in the Bolivia timezone", () => {
    assert.match(formatProductRegistrationDate("2026-02-01T02:00:00.000Z"), /31.*enero.*2026/i)
  })

  it("handles missing and invalid registration dates", () => {
    assert.equal(formatProductRegistrationDate(null), "No disponible")
    assert.equal(formatProductRegistrationDate("invalid-date"), "No disponible")
  })
})

describe("getProductCategoryLabel", () => {
  it("uses the name when the API returns a category object", () => {
    assert.equal(getProductCategoryLabel({ id: "category-1", name: "Bebidas" }), "Bebidas")
  })

  it("preserves category strings and handles a missing category", () => {
    assert.equal(getProductCategoryLabel("Bebidas"), "Bebidas")
    assert.equal(getProductCategoryLabel(null), "Sin categoría")
    assert.equal(getProductCategoryLabel(undefined), "Sin categoría")
  })
})

describe("getProductPhotoUri", () => {
  it("supports absolute, relative, and alternate product photos", () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"

    assert.equal(getProductPhotoUri({ photo: "https://cdn.test/item.jpg" }), "https://cdn.test/item.jpg")
    assert.equal(getProductPhotoUri({ photo: "/uploads/item.jpg" }), "https://erp.somme.test/uploads/item.jpg")
    assert.equal(getProductPhotoUri({ photo: null, photos: ["/uploads/alternate.jpg"] }), "https://erp.somme.test/uploads/alternate.jpg")
    assert.equal(getProductPhotoUri({ photo: null, photos: [] }), null)
  })
})

describe("getProductPhotoUris", () => {
  it("returns valid, unique product photos in display order", () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"

    assert.deepEqual(getProductPhotoUris({
      photo: " /uploads/main.jpg ",
      photos: ["/uploads/main.jpg", "https://cdn.test/alternate.jpg", "", "  "],
    }), [
      "https://erp.somme.test/uploads/main.jpg",
      "https://cdn.test/alternate.jpg",
    ])
  })
})