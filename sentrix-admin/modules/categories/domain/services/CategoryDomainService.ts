





const INVARIABLE_TOKENS = new Set(["ups", "wifi", "hdmi", "vga", "ip", "sd", "ptz", "cctv", "utp"])




export function sanitizeCategoryName(name: string): string {
  return name.trim().replace(/\s+/g, " ")
}




function stripAccents(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "")
}





function singularizeToken(token: string): string {
  if (token.length <= 3 || INVARIABLE_TOKENS.has(token)) return token
  if (token.endsWith("ces")) return `${token.slice(0, -3)}z`
  if (token.endsWith("es") && token.length > 4) return token.slice(0, -2)
  if (token.endsWith("s") && token.length > 4) return token.slice(0, -1)
  return token
}









export function getCategorySemanticKey(name: string): string {
  const cleaned = stripAccents(sanitizeCategoryName(name))
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()

  return cleaned
    .split(" ")
    .filter(Boolean)
    .map(singularizeToken)
    .join(" ")
}





export function getDetailSubcategoryName(
  parentName: string,
  description: string | null | undefined,
): string | null {
  const sanitizedDescription = sanitizeCategoryName(description ?? "")
  if (!sanitizedDescription) return null
  if (getCategorySemanticKey(sanitizedDescription) === getCategorySemanticKey(parentName)) return null
  if (sanitizedDescription.length > 50) return null
  if (sanitizedDescription.split(/\s+/).length > 6) return null
  if (/[.!?¿¡:;]/.test(sanitizedDescription)) return null
  if (sanitizedDescription.length < 3) return null
  return sanitizedDescription
}





export function normalizeCategoryDescription(description: string | null | undefined): string | null {
  const sanitized = sanitizeCategoryName(description ?? "")
  if (!sanitized) return null

  return sanitized.length > 220 ? `${sanitized.slice(0, 217).trim()}...` : sanitized
}





export function shouldUpdateCategoryDescription(
  currentDescription: string | null | undefined,
  nextDescription: string | null | undefined,
  categoryName: string,
): boolean {
  const next = normalizeCategoryDescription(nextDescription)
  if (!next) return false

  const current = normalizeCategoryDescription(currentDescription)
  if (!current) return true

  const normalizedCurrent = getCategorySemanticKey(current)
  const normalizedName = getCategorySemanticKey(categoryName)

  if (normalizedCurrent === normalizedName) return true
  if (/^sin descripcion$/i.test(stripAccents(current))) return true

  const currentLooksLikeLegacyDetail =
    current.length <= 50 &&
    current.split(/\s+/).length <= 6 &&
    !/[.!?¿¡:;]/.test(current)

  return currentLooksLikeLegacyDetail
}




export type CategoryWithCounts = {
  id: string
  name: string
  description: string | null
  parentId: string | null
  _count: {
    children: number
    products: number
    productCatalogs: number
  }
}








export function sortCanonicalCategories(
  a: { name: string; _count: { children: number; products: number; productCatalogs: number } },
  b: { name: string; _count: { children: number; products: number; productCatalogs: number } },
): number {
  const childrenDiff = b._count.children - a._count.children
  if (childrenDiff !== 0) return childrenDiff

  const relationDiff =
    b._count.products + b._count.productCatalogs - (a._count.products + a._count.productCatalogs)
  if (relationDiff !== 0) return relationDiff

  const lengthDiff = sanitizeCategoryName(a.name).length - sanitizeCategoryName(b.name).length
  if (lengthDiff !== 0) return lengthDiff

  return sanitizeCategoryName(a.name).localeCompare(sanitizeCategoryName(b.name), "es", {
    sensitivity: "base",
  })
}