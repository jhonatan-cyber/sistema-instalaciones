import type { Product } from "@/lib/types"

export const HOME_NEW_ARRIVALS_LIMIT = 6

function sortByNewest(products: Product[]): Product[] {
  return [...products].sort((a, b) => {
    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0
    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0
    if (dateA && dateB) return dateB - dateA
    if (dateA) return -1
    if (dateB) return 1
    return 0
  })
}

export function getHomeNewArrivals(products: Product[]): Product[] {
  return sortByNewest(products).slice(0, HOME_NEW_ARRIVALS_LIMIT)
}

export function getCatalogShowcaseProducts(
  products: Product[],
  random: () => number = Math.random,
): Product[] {
  const newArrivalIds = new Set(getHomeNewArrivals(products).map((product) => product.id))
  const catalogProducts = products.filter((product) => !newArrivalIds.has(product.id))

  for (let index = catalogProducts.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(random() * (index + 1))
    const currentProduct = catalogProducts[index]
    const randomProduct = catalogProducts[randomIndex]
    if (!currentProduct || !randomProduct) continue
    catalogProducts[index] = randomProduct
    catalogProducts[randomIndex] = currentProduct
  }

  return catalogProducts
}