import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { prepareQuotationSaleItems } from "./quotation-inventory"
import type { MobileQuotationItem, MobileProduct } from "../../types/mobile"

const quotationItems: MobileQuotationItem[] = [
  { productId: "branch-product-1", productName: "Router", quantity: 2, price: 50, subtotal: 100 },
]

const products: MobileProduct[] = [
  {
    id: "catalog-product-1",
    name: "Router",
    stock: 20,
    branchProducts: [
      { id: "branch-product-1", branchId: "branch-1", stock: 3, salePrice: 55 },
      { id: "branch-product-2", branchId: "branch-2", stock: 10, salePrice: 55 },
    ],
  },
]

describe("quotation inventory validation", () => {
  it("creates sale lines using the selected branch inventory and quoted prices", () => {
    assert.deepEqual(prepareQuotationSaleItems(quotationItems, products, "branch-1"), {
      items: [{ productId: "branch-product-1", quantity: 2, price: 50, priceType: "customer" }],
      error: null,
    })
  })

  it("rejects products that are not available in the selected branch", () => {
    const result = prepareQuotationSaleItems(quotationItems, products, "branch-3")

    assert.equal(result.items, null)
    assert.equal(result.error, "Router ya no está disponible en la sucursal seleccionada.")
  })

  it("checks combined quantities when a product appears more than once", () => {
    const result = prepareQuotationSaleItems([
      ...quotationItems,
      { ...quotationItems[0], quantity: 2 },
    ], products, "branch-1")

    assert.equal(result.items, null)
    assert.equal(result.error, "Stock insuficiente para Router: disponibles 3, solicitados 4.")
  })

  it("rejects invalid quantities before creating a sale", () => {
    const result = prepareQuotationSaleItems(
      [{ ...quotationItems[0], quantity: 0 }],
      products,
      "branch-1",
    )

    assert.equal(result.items, null)
    assert.equal(result.error, "La cantidad de Router no es válida.")
  })
})