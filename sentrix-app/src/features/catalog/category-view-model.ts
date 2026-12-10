import type { MobileCategory, MobileCategorySummary } from "../../types/mobile"

export function getCategoryViewItems(
  categories: MobileCategory[],
  parentCategory: MobileCategory | null | undefined,
  isSubcategoryView: boolean,
  query: string,
): MobileCategorySummary[] {
  const items = isSubcategoryView ? parentCategory?.children ?? [] : categories
  const normalizedQuery = query.trim().toLocaleLowerCase()
  if (!normalizedQuery) return items

  return items.filter((item) =>
    `${item.name} ${item.description ?? ""}`.toLocaleLowerCase().includes(normalizedQuery),
  )
}

export function getCategoryProductCount(category: MobileCategory): number {
  return (category._count?.products ?? 0) +
    (category.children?.reduce((total, child) => total + (child._count?.products ?? 0), 0) ?? 0)
}