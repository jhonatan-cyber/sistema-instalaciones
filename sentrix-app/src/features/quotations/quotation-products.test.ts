import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { MobileProduct } from "../../types/mobile"
import { getNextQuotationProductPage, getQuotationProductOptions } from "./quotation-products"

const products: MobileProduct[] = [
  {
    id: "product-1",
    name: "Router",
    stock: 20,
    salePrice: 50,
    branchProducts: [
      { id: "branch-product-1", branchId: "branch-1", stock: 3, salePrice: 55 },
      { id: "branch-product-2", branchId: "branch-2", stock: 10, salePrice: 60 },
    ],
  },
]

describe("quotation product catalog", () => {
  it("uses each catalog product once without branch-specific IDs or prices", () => {
    assert.deepEqual(getQuotationProductOptions([...products, ...products]), [
      { value: "product-1", name: "Router", price: 50 },
    ])
  })

  it("returns the next page only while more products are available", () => {
    assert.equal(getNextQuotationProductPage(1, 3), 2)
    assert.equal(getNextQuotationProductPage(3, 3), null)
    assert.equal(getNextQuotationProductPage(0, 0), null)
  })
})