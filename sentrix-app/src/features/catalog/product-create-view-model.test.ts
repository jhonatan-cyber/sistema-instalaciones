import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { calculateCustomerPrice, getProductCategoryInput, getProductCategorySelection, mergeProductPhotos } from "./product-create-view-model.ts"
import type { MobileCategory } from "../../types/mobile"

const categories: MobileCategory[] = [
  {
    id: "category-1",
    name: "Cámaras",
    active: true,
    children: [{ id: "subcategory-1", name: "Analógicas", parentId: "category-1", active: true }],
  },
]

describe("product create form view model", () => {
  it("keeps the selected category as the parent and selects its subcategory", () => {
    const selection = getProductCategorySelection(categories, categories[0].children![0])

    assert.equal(selection.category?.id, "category-1")
    assert.equal(selection.subcategoryId, "subcategory-1")
  })

  it("uses existing product category data when editing", () => {
    const selection = getProductCategorySelection(categories, categories[0], {
      id: "product-1",
      name: "Cámara",
      categoryId: "category-1",
      subcategoryId: "subcategory-1",
      stock: 0,
    })

    assert.equal(selection.category?.id, "category-1")
    assert.equal(selection.subcategoryId, "subcategory-1")
  })

  it("sends the selected subcategory as categoryId with its parent category", () => {
    assert.deepEqual(getProductCategoryInput("category-1", "subcategory-1"), {
      categoryId: "subcategory-1",
      parentId: "category-1",
    })
  })

  it("calculates customer price from the installer price and configured factor", () => {
    assert.equal(calculateCustomerPrice(100, 1.2), 120)
    assert.equal(calculateCustomerPrice(14.99, 1.2), 17.99)
    assert.equal(calculateCustomerPrice(0, 1.2), null)
  })

  it("deduplicates image paths while preserving their order", () => {
    assert.deepEqual(mergeProductPhotos(["/one.jpg", "/two.jpg"], ["/one.jpg", " "]), ["/one.jpg", "/two.jpg"])
  })
})