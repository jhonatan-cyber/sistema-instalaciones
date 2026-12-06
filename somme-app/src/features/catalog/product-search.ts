import type { MobileProduct } from "../../types/mobile"

const excludedSearchKeys = new Set([
  "id",
  "photo",
  "photos",
  "purchaseprice",
  "unitcost",
  "costprice",
  "profit",
  "margin",
  "grossprofit",
  "netprofit",
])

export function normalizeProductSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

function collectSearchValues(value: unknown, key = ""): string[] {
  if (excludedSearchKeys.has(key.toLowerCase())) return []
  if (typeof value === "string") return value.trim() ? [value] : []
  if (typeof value === "number") return [String(value), value.toFixed(2)]
  if (typeof value === "boolean") return [String(value)]
  if (Array.isArray(value)) return value.flatMap((item) => collectSearchValues(item))
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([childKey, childValue]) => collectSearchValues(childValue, childKey))
  }
  return []
}

export function matchesProductSearch(product: MobileProduct, searchText: string): boolean {
  const searchTerms = normalizeProductSearchText(searchText).split(" ").filter(Boolean)
  if (searchTerms.length === 0) return true

  const searchableText = normalizeProductSearchText(collectSearchValues(product).join(" "))
  return searchTerms.every((term) => searchableText.includes(term))
}

export function getProductSearchSuggestions(
  products: MobileProduct[],
  searchText: string,
  limit = 4,
): MobileProduct[] {
  const normalizedSearch = normalizeProductSearchText(searchText)
  if (!normalizedSearch) return []

  return products
    .filter((product) => matchesProductSearch(product, searchText))
    .map((product) => {
      const name = normalizeProductSearchText(product.name)
      const code = normalizeProductSearchText(product.code ?? "")
      const score = name.startsWith(normalizedSearch) ? 3 : name.includes(normalizedSearch) ? 2 : code.includes(normalizedSearch) ? 1 : 0
      return { product, score }
    })
    .sort((left, right) => right.score - left.score || left.product.name.localeCompare(right.product.name, "es"))
    .slice(0, limit)
    .map(({ product }) => product)
}