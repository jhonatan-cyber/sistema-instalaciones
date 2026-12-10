import type { MobileCategory, MobileCategorySummary, MobileProduct } from "../../types/mobile"

export type ProductCategorySelection = {
  category: MobileCategory | null
  subcategoryId: string
}

export function getProductCategoryInput(categoryId: string, subcategoryId: string) {
  return {
    categoryId: subcategoryId || categoryId,
    parentId: subcategoryId ? categoryId : null,
  }
}

export function getProductCategorySelection(
  categories: MobileCategory[],
  selectedCategory: MobileCategorySummary | null,
  product?: MobileProduct,
): ProductCategorySelection {
  const allCategories = categories.flatMap((category) => [category, ...(category.children ?? [])])
  const productCategory = allCategories.find(({ id }) => id === product?.subcategoryId)
    ?? allCategories.find(({ id }) => id === product?.categoryId)
  const selected = productCategory ?? (selectedCategory
    ? allCategories.find(({ id }) => id === selectedCategory.id)
    : undefined)
  const categoryId = selected?.parentId ?? selected?.id
  const category = categories.find(({ id }) => id === categoryId)
    ?? categories.find(({ id }) => id === selectedCategory?.parentId)
    ?? categories.find(({ id }) => id === selectedCategory?.id)
    ?? categories.find((item) => item.active)
    ?? categories[0]
    ?? null

  return {
    category,
    subcategoryId: selected?.parentId ? selected.id : "",
  }
}

export function calculateCustomerPrice(installerPrice: number, multiplier: number): number | null {
  if (!Number.isFinite(installerPrice) || installerPrice <= 0 || !Number.isFinite(multiplier) || multiplier <= 0) {
    return null
  }
  return Math.round((installerPrice * multiplier + Number.EPSILON) * 100) / 100
}

export function mergeProductPhotos(...photoGroups: (string | null | undefined)[][]): string[] {
  return [...new Set(photoGroups.flat().map((photo) => photo?.trim()).filter((photo): photo is string => Boolean(photo)))]
}