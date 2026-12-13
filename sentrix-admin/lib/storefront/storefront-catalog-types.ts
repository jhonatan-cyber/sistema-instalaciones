import type { Prisma } from "@prisma/client";

export type StorefrontCategorySource = Prisma.CategoryGetPayload<{
  select: {
    id: true;
    name: true;
    icon: true;
    description: true;
    active: true;
  };
}>;

export type StorefrontCategoryWithProductCountSource =
  Prisma.CategoryGetPayload<{
    include: {
      _count: {
        select: {
          productCatalogs: true;
        };
      };
    };
  }>;

export type StorefrontProductSource = Prisma.ProductGetPayload<{
  include: {
    category: true;
  };
}>;

export type StorefrontCatalogProductSource = Prisma.ProductCatalogGetPayload<{
  include: {
    category: true;
    brand: true;
    inventories: true;
  };
}>;

export interface StorefrontCategoryDto {
  id: string;
  name: string;
  icon: string | null;
  description: string | null;
  active: boolean;
}

export interface StorefrontCategoryWithCountDto extends StorefrontCategoryDto {
  productCount: number;
}

export interface StorefrontProductDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  brand: string | null;
  brandId: string | null;
  brandLogo: string | null;
  model: string | null;
  nextArrivalDate: string | null;
  price: number;
  originalPrice: number | null;
  discountPercent: number | null;
  onSale: boolean;
  saleEndDate: string | null;
  stock: number;
  minimumStock: number;
  unit: string;
  active: boolean;
  categoryId: string;
  category: string | null;
  imageUrl: string | null;
  photo: string | null;
  images: string[];
  inStock: boolean;
  lowStock: boolean;
  createdAt: string;
}

export interface StorefrontProductWhereParams {
  search?: string | null;
  categoryId?: string | null;
}

export interface StorefrontCatalogProductWhereParams {
  search?: string | null;
}
