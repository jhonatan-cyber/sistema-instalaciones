import type { Prisma } from "@prisma/client";
import type {
  StorefrontCatalogProductWhereParams,
  StorefrontProductWhereParams,
} from "./storefront-catalog-types";

export function parsePositiveInteger(
  value: string | null,
  fallback: number,
  options: { min?: number; max?: number } = {},
): number {
  const parsed = Number.parseInt(value ?? "", 10);
  const baseValue = Number.isFinite(parsed) ? parsed : fallback;
  const min = options.min ?? 1;
  const max = options.max ?? Number.MAX_SAFE_INTEGER;

  return Math.min(Math.max(baseValue, min), max);
}

export function buildStorefrontProductWhere({
  search,
}: StorefrontProductWhereParams = {}): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {
    active: true,
    category: { is: { active: true } },
  };

  const normalizedSearch = search?.trim();
  if (normalizedSearch) {
    where.OR = [
      { name: { contains: normalizedSearch, mode: "insensitive" } },
      { code: { contains: normalizedSearch, mode: "insensitive" } },
      { model: { contains: normalizedSearch, mode: "insensitive" } },
      { description: { contains: normalizedSearch, mode: "insensitive" } },
      {
        category: {
          is: { name: { contains: normalizedSearch, mode: "insensitive" } },
        },
      },
      {
        brand: {
          is: { name: { contains: normalizedSearch, mode: "insensitive" } },
        },
      },
    ];
  }

  return where;
}

export function buildStorefrontCatalogProductWhere({
  search,
}: StorefrontCatalogProductWhereParams = {}): Prisma.ProductCatalogWhereInput {
  const where: Prisma.ProductCatalogWhereInput = {
    active: true,
    category: { is: { active: true } },
    inventories: { some: { status: "active" } },
  };

  const normalizedSearch = search?.trim();
  if (normalizedSearch) {
    where.OR = [
      { name: { contains: normalizedSearch, mode: "insensitive" } },
      { code: { contains: normalizedSearch, mode: "insensitive" } },
      { model: { contains: normalizedSearch, mode: "insensitive" } },
      { description: { contains: normalizedSearch, mode: "insensitive" } },
      {
        category: {
          is: { name: { contains: normalizedSearch, mode: "insensitive" } },
        },
      },
      {
        brand: {
          is: { name: { contains: normalizedSearch, mode: "insensitive" } },
        },
      },
    ];
  }

  return where;
}
