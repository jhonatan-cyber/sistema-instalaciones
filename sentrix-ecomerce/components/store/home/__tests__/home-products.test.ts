import { describe, expect, it } from "vitest"
import { getCatalogShowcaseProducts, getHomeNewArrivals } from "@/components/store/home/home-products"
import type { Product } from "@/lib/types"

const products: Product[] = Array.from({ length: 12 }, (_, index) => ({
  id: `product-${index}`,
  name: `Product ${index}`,
  price: 100,
  stock: 5,
  image_url: null,
  category: "Test",
  description: null,
  createdAt: new Date(2025, 0, index + 1).toISOString(),
}))

describe("home product selection", () => {
  it("keeps the six newest products out of the randomized catalog showcase", () => {
    const newArrivals = getHomeNewArrivals(products)
    const catalogProducts = getCatalogShowcaseProducts(products, () => 0)

    expect(newArrivals.map((product) => product.id)).toEqual([
      "product-11", "product-10", "product-9", "product-8", "product-7", "product-6",
    ])
    expect(catalogProducts.map((product) => product.id)).toEqual([
      "product-1", "product-2", "product-3", "product-4", "product-5", "product-0",
    ])
    expect(catalogProducts.some((product) => newArrivals.some((arrival) => arrival.id === product.id)))
      .toBe(false)
  })

  it("returns no catalog products when every product is already a new arrival", () => {
    expect(getCatalogShowcaseProducts(products.slice(0, 6))).toEqual([])
  })
})