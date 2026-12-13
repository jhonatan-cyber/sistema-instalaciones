import {
  getStorefrontCommercialCategoryKey,
  getStorefrontCommercialCategoryName,
} from "@/modules/storefront-products/domain/services/StorefrontCategoryDomainService";
import type {
  StorefrontCategoryDto,
  StorefrontCategorySource,
  StorefrontCategoryWithCountDto,
  StorefrontCategoryWithProductCountSource,
} from "./storefront-catalog-types";

export {
  getStorefrontCommercialCategoryName,
  getStorefrontCommercialCategoryKey,
} from "@/modules/storefront-products/domain/services/StorefrontCategoryDomainService";

export function mapStorefrontCategory(
  category: StorefrontCategorySource,
): StorefrontCategoryDto {
  return {
    id: getStorefrontCommercialCategoryKey(category.name),
    name: getStorefrontCommercialCategoryName(category.name),
    icon: category.icon ?? null,
    description: category.description ?? null,
    active: category.active,
  };
}

export function mapStorefrontCategoryWithCount(
  category: StorefrontCategoryWithProductCountSource,
): StorefrontCategoryWithCountDto {
  return {
    ...mapStorefrontCategory(category),
    productCount: category._count.productCatalogs,
  };
}

export function groupStorefrontCategoriesWithCount(
  categories: StorefrontCategoryWithProductCountSource[],
): StorefrontCategoryWithCountDto[] {
  const groupedCategories = new Map<string, StorefrontCategoryWithCountDto>();

  for (const category of categories) {
    const commercialName = getStorefrontCommercialCategoryName(category.name);
    const groupKey = getStorefrontCommercialCategoryKey(category.name);
    const currentCategory = groupedCategories.get(groupKey);

    if (currentCategory) {
      currentCategory.productCount += category._count.productCatalogs;
      if (!currentCategory.icon && category.icon) {
        currentCategory.icon = category.icon;
      }
      if (!currentCategory.description && category.description) {
        currentCategory.description = category.description;
      }
      continue;
    }

    groupedCategories.set(groupKey, {
      id: groupKey,
      name: commercialName,
      icon: category.icon ?? null,
      description: category.description ?? null,
      active: category.active,
      productCount: category._count.productCatalogs,
    });
  }

  return Array.from(groupedCategories.values()).sort((left, right) =>
    left.name.localeCompare(right.name, "es"),
  );
}
