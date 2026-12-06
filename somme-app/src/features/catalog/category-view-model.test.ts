import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { getCategoryProductCount, getCategoryViewItems } from "./category-view-model"
import type { MobileCategory } from "../../types/mobile"

const category: MobileCategory = {
  id: "category-1",
  name: "Bebidas",
  active: true,
  children: [{ id: "subcategory-1", name: "Jugos", parentId: "category-1", active: true }],
}

describe("getCategoryViewItems", () => {
  it("keeps subcategories out of the main category list and its search", () => {
    assert.deepEqual(getCategoryViewItems([category], null, false, ""), [category])
    assert.deepEqual(getCategoryViewItems([category], null, false, "Jugos"), [])
  })

  it("shows and searches only the selected category's subcategories", () => {
    assert.deepEqual(getCategoryViewItems([category], category, true, ""), category.children)
    assert.deepEqual(getCategoryViewItems([category], category, true, "jug"), category.children)
    assert.deepEqual(getCategoryViewItems([category], category, true, "refrescos"), [])
  })
})

describe("getCategoryProductCount", () => {
  it("includes products assigned to the parent and its subcategories", () => {
    assert.equal(
      getCategoryProductCount({
        ...category,
        _count: { products: 0, subProducts: 2 },
        children: [
          { id: "subcategory-1", name: "Cámaras analógicas", parentId: "category-1", active: true, _count: { products: 35 } },
          { id: "subcategory-2", name: "Accesorios", parentId: "category-1", active: true, _count: { products: 4 } },
        ],
      }),
      39,
    )
  })

  it("keeps direct products in the count and does not treat subcategory count as products", () => {
    assert.equal(getCategoryProductCount({ ...category, _count: { products: 3, subProducts: 8 } }), 3)
  })
})