import type { MobileProduct } from "../../types/mobile"

export const quotationProductsPageSize = 30

export type QuotationProductOption = {
  value: string
  name: string
  price: number
}

export function getNextQuotationProductPage(currentPage: number, totalPages: number): number | null {
  return currentPage < totalPages ? currentPage + 1 : null
}

export function getQuotationProductOptions(products: MobileProduct[]): QuotationProductOption[] {
  const seenIds = new Set<string>()

  return products.flatMap((product) => {
    if (!product.id || seenIds.has(product.id)) return []
    seenIds.add(product.id)
    const price = Number(product.salePrice)
    return [{ value: product.id, name: product.name, price: Number.isFinite(price) ? price : 0 }]
  })
}