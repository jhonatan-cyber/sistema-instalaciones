/**
 * CategoryDomainService - Pure domain logic for category operations
 * NO Prisma imports - framework-agnostic business rules
 * Migrated from lib/categories/canonicalization.ts
 */

const INVARIABLE_TOKENS = new Set(["ups", "wifi", "hdmi", "vga", "ip", "sd", "ptz", "cctv", "utp"])

/**
 * Sanitize a category name - trim and normalize whitespace
 */
export function sanitizeCategoryName(name: string): string {
  return name.trim().replace(/\s+/g, " ")
}

/**
 * Strip accents from a string (é -> e, ñ -> n, etc.)
 */
function stripAccents(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "")
}

/**
 * Singularize a token (cameras -> camera, products -> product)
 * Skip tokens in INVARIABLE_TOKENS set (like "ups", "wifi", etc.)
 */
function singularizeToken(token: string): string {
  if (token.length <= 3 || INVARIABLE_TOKENS.has(token)) return token
  if (token.endsWith("ces")) return `${token.slice(0, -3)}z`
  if (token.endsWith("es") && token.length > 4) return token.slice(0, -2)
  if (token.endsWith("s") && token.length > 4) return token.slice(0, -1)
  return token
}

/**
 * Generate a semantic key from a category name for comparison
 * - Strips accents
 * - Lowercases
 * - Removes special characters
 * - Singularizes tokens
 * - Joins with spaces
 */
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

/**
 * Get detail subcategory name from a parent's description
 * Returns null if the description doesn't qualify as a subcategory name
 */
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

/**
 * Normalize a category description
 * Truncates to 220 characters if too long
 */
export function normalizeCategoryDescription(description: string | null | undefined): string | null {
  const sanitized = sanitizeCategoryName(description ?? "")
  if (!sanitized) return null

  return sanitized.length > 220 ? `${sanitized.slice(0, 217).trim()}...` : sanitized
}

/**
 * Check if a category description should be updated
 * Considers whether current description is a legacy auto-generated one
 */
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

/**
 * Category with counts for canonical operations
 */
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

/**
 * Sort categories by canonical criteria:
 * 1. Most children
 * 2. Most relations (products + catalogs)
 * 3. Shortest name
 * 4. Alphabetical (es locale)
 */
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