import type {
  StorefrontCatalogProductSource,
  StorefrontProductDto,
  StorefrontProductSource,
} from "./storefront-catalog-types";
import {
  getStorefrontCommercialCategoryKey,
  mapStorefrontCategory,
} from "./storefront-category-mappers";

function normalizeStorefrontProductIdentity(
  value: string | null | undefined,
): string {
  return (value ?? "").trim().toLowerCase();
}

function getStorefrontProductGroupKey(
  product: StorefrontProductSource,
): string {
  const normalizedCode = normalizeStorefrontProductIdentity(product.code);

  if (normalizedCode) {
    return `code:${normalizedCode}`;
  }

  return [
    "product",
    normalizeStorefrontProductIdentity(product.categoryId),
    normalizeStorefrontProductIdentity(product.name),
    normalizeStorefrontProductIdentity(product.model),
  ].join(":");
}

function getStorefrontProductImageCount(
  product: StorefrontProductSource,
): number {
  const photosCount = Array.isArray(product.photos)
    ? product.photos.filter(
        (value: unknown): value is string =>
          typeof value === "string" && value.length > 0,
      ).length
    : 0;

  return photosCount + (product.photo ? 1 : 0);
}

function pickPreferredStorefrontProduct(
  current: StorefrontProductSource,
  candidate: StorefrontProductSource,
): StorefrontProductSource {
  const currentImageCount = getStorefrontProductImageCount(current);
  const candidateImageCount = getStorefrontProductImageCount(candidate);

  if (candidateImageCount !== currentImageCount) {
    return candidateImageCount > currentImageCount ? candidate : current;
  }

  if (candidate.stock !== current.stock) {
    return candidate.stock > current.stock ? candidate : current;
  }

  return candidate.createdAt > current.createdAt ? candidate : current;
}

function getStorefrontCatalogProductGroupKey(
  product: StorefrontCatalogProductSource,
): string {
  const normalizedCode = normalizeStorefrontProductIdentity(product.code);

  if (normalizedCode) {
    return `code:${normalizedCode}`;
  }

  return [
    "catalog",
    normalizeStorefrontProductIdentity(product.categoryId),
    normalizeStorefrontProductIdentity(product.name),
    normalizeStorefrontProductIdentity(product.brand?.name),
    normalizeStorefrontProductIdentity(product.model),
  ].join(":");
}

function getStorefrontCatalogStock(
  product: StorefrontCatalogProductSource,
): number {
  return product.inventories
    .filter((inventory) => inventory.status === "active")
    .reduce((total, inventory) => total + Math.max(0, inventory.stock), 0);
}

function getStorefrontCatalogProductImageCount(
  product: StorefrontCatalogProductSource,
): number {
  const photosCount = product.photos.filter(
    (value) => typeof value === "string" && value.length > 0,
  ).length;

  return photosCount + (product.photo ? 1 : 0);
}

function pickPreferredStorefrontCatalogProduct(
  current: StorefrontCatalogProductSource,
  candidate: StorefrontCatalogProductSource,
): StorefrontCatalogProductSource {
  const currentImageCount = getStorefrontCatalogProductImageCount(current);
  const candidateImageCount = getStorefrontCatalogProductImageCount(candidate);

  if (candidateImageCount !== currentImageCount) {
    return candidateImageCount > currentImageCount ? candidate : current;
  }

  const currentStock = getStorefrontCatalogStock(current);
  const candidateStock = getStorefrontCatalogStock(candidate);

  if (candidateStock !== currentStock) {
    return candidateStock > currentStock ? candidate : current;
  }

  return candidate.createdAt > current.createdAt ? candidate : current;
}

export function resolveStorefrontImageUrl(
  imagePath: string | null | undefined,
  baseUrl: string,
): string | null {
  if (!imagePath) {
    return null;
  }

  if (
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://") ||
    imagePath.startsWith("data:")
  ) {
    return imagePath;
  }

  const trimmedPath = imagePath.trim();
  let normalizedPath = trimmedPath;

  if (!normalizedPath.startsWith("/")) {
    normalizedPath = `/${normalizedPath}`;
  }

  if (normalizedPath.startsWith("/img/")) {
    return new URL(normalizedPath, baseUrl).toString();
  }

  if (normalizedPath.startsWith("/products/")) {
    normalizedPath = `/img${normalizedPath}`;
    return new URL(normalizedPath, baseUrl).toString();
  }

  if (!normalizedPath.includes("/")) {
    normalizedPath = `/img/products/${normalizedPath}`;
  }

  return new URL(normalizedPath, baseUrl).toString();
}

export function mapStorefrontProduct(
  product: StorefrontProductSource,
  baseUrl: string,
): StorefrontProductDto {
  const productPhotos = Array.isArray(product.photos)
    ? product.photos.filter(
        (value: unknown): value is string =>
          typeof value === "string" && value.length > 0,
      )
    : [];
  const normalizedImages = productPhotos
    .map((imagePath: string) => resolveStorefrontImageUrl(imagePath, baseUrl))
    .filter((value: string | null): value is string => Boolean(value));
  const primaryImage =
    resolveStorefrontImageUrl(product.photo, baseUrl) ??
    normalizedImages[0] ??
    null;

  return {
    id: product.id,
    code: product.code,
    name: product.name,
    description: product.description ?? null,
    brand: null,
    brandId: null,
    brandLogo: null,
    model: product.model ?? null,
    nextArrivalDate: null,
    price: Number(product.salePrice),
    originalPrice: null,
    discountPercent: null,
    onSale: false,
    saleEndDate: null,
    stock: product.stock,
    minimumStock: product.minimumStock,
    unit: product.unit,
    active: product.active,
    categoryId: product.category
      ? getStorefrontCommercialCategoryKey(product.category.name)
      : product.categoryId,
    category: product.category
      ? (mapStorefrontCategory(product.category)?.name ?? null)
      : null,
    imageUrl: primaryImage,
    photo: product.photo ?? normalizedImages[0] ?? null,
    images: normalizedImages,
    inStock: product.stock > 0,
    lowStock: product.stock > 0 && product.stock <= product.minimumStock,
    createdAt: product.createdAt.toISOString(),
  };
}

export function mapStorefrontCatalogProduct(
  product: StorefrontCatalogProductSource,
  baseUrl: string,
): StorefrontProductDto {
  const normalizedImages = product.photos
    .map((imagePath) => resolveStorefrontImageUrl(imagePath, baseUrl))
    .filter((value: string | null): value is string => Boolean(value));
  const primaryImage =
    resolveStorefrontImageUrl(product.photo, baseUrl) ??
    normalizedImages[0] ??
    null;
  const stock = getStorefrontCatalogStock(product);

  return {
    id: product.id,
    code: product.code ?? product.id,
    name: product.name,
    description: product.description ?? null,
    brand: product.brand?.name ?? null,
    brandId: product.brandId ?? null,
    brandLogo: resolveStorefrontImageUrl(product.brand?.logo ?? null, baseUrl),
    model: product.model ?? null,
    nextArrivalDate: product.nextArrivalDate
      ? product.nextArrivalDate.toISOString()
      : null,
    price: Number(product.salePrice),
    originalPrice:
      product.onSale && product.originalPrice
        ? Number(product.originalPrice)
        : null,
    discountPercent:
      product.onSale && product.discountPercent
        ? product.discountPercent
        : null,
    onSale: product.onSale ?? false,
    saleEndDate: product.saleEndDate ? product.saleEndDate.toISOString() : null,
    stock,
    minimumStock: product.minimumStock,
    unit: product.unit,
    active: product.active,
    categoryId: getStorefrontCommercialCategoryKey(product.category.name),
    category: product.category.name,
    imageUrl: primaryImage,
    photo: product.photo ?? normalizedImages[0] ?? null,
    images: normalizedImages,
    inStock: stock > 0,
    lowStock: stock > 0 && stock <= product.minimumStock,
    createdAt: product.createdAt.toISOString(),
  };
}

export function mapStorefrontProducts(
  products: StorefrontProductSource[],
  baseUrl: string,
): StorefrontProductDto[] {
  const groupedProducts = new Map<
    string,
    {
      preferred: StorefrontProductSource;
      stock: number;
      minimumStock: number;
      photoCandidates: string[];
      imageCandidates: string[];
    }
  >();

  for (const product of products) {
    const key = getStorefrontProductGroupKey(product);
    const photoCandidates = product.photo ? [product.photo] : [];
    const imageCandidates = Array.isArray(product.photos)
      ? product.photos.filter(
          (value: unknown): value is string =>
            typeof value === "string" && value.length > 0,
        )
      : [];
    const existing = groupedProducts.get(key);

    if (!existing) {
      groupedProducts.set(key, {
        preferred: product,
        stock: product.stock,
        minimumStock: product.minimumStock,
        photoCandidates,
        imageCandidates,
      });
      continue;
    }

    existing.preferred = pickPreferredStorefrontProduct(
      existing.preferred,
      product,
    );
    existing.stock += product.stock;
    existing.minimumStock = Math.max(
      existing.minimumStock,
      product.minimumStock,
    );
    existing.photoCandidates.push(...photoCandidates);
    existing.imageCandidates.push(...imageCandidates);
  }

  return Array.from(groupedProducts.values()).map((entry) => {
    const mergedPhotos = Array.from(
      new Set(
        [...entry.photoCandidates, ...entry.imageCandidates].filter(Boolean),
      ),
    );
    const primaryPhoto = mergedPhotos[0] ?? entry.preferred.photo ?? null;

    return mapStorefrontProduct(
      {
        ...entry.preferred,
        stock: entry.stock,
        minimumStock: entry.minimumStock,
        photo: primaryPhoto,
        photos: mergedPhotos,
      } as StorefrontProductSource,
      baseUrl,
    );
  });
}

export function mapStorefrontCatalogProducts(
  products: StorefrontCatalogProductSource[],
  baseUrl: string,
): StorefrontProductDto[] {
  const groupedProducts = new Map<
    string,
    {
      preferred: StorefrontCatalogProductSource;
      stock: number;
      minimumStock: number;
      photoCandidates: string[];
      imageCandidates: string[];
    }
  >();

  for (const product of products) {
    const key = getStorefrontCatalogProductGroupKey(product);
    const photoCandidates = product.photo ? [product.photo] : [];
    const imageCandidates = product.photos.filter(Boolean);
    const existing = groupedProducts.get(key);
    const productStock = getStorefrontCatalogStock(product);

    if (!existing) {
      groupedProducts.set(key, {
        preferred: product,
        stock: productStock,
        minimumStock: product.minimumStock,
        photoCandidates,
        imageCandidates,
      });
      continue;
    }

    existing.preferred = pickPreferredStorefrontCatalogProduct(
      existing.preferred,
      product,
    );
    existing.stock += productStock;
    existing.minimumStock = Math.max(
      existing.minimumStock,
      product.minimumStock,
    );
    existing.photoCandidates.push(...photoCandidates);
    existing.imageCandidates.push(...imageCandidates);
  }

  return Array.from(groupedProducts.values()).map((entry) => {
    const mergedPhotos = Array.from(
      new Set(
        [...entry.photoCandidates, ...entry.imageCandidates].filter(Boolean),
      ),
    );

    return mapStorefrontCatalogProduct(
      {
        ...entry.preferred,
        photo: mergedPhotos[0] ?? entry.preferred.photo ?? null,
        photos: mergedPhotos,
        minimumStock: entry.minimumStock,
        inventories: [
          {
            id: "__aggregated__",
            productCatalogId: entry.preferred.id,
            branchId: null,
            stock: entry.stock,
            status: "active",
            createdAt: entry.preferred.createdAt,
            updatedAt: entry.preferred.updatedAt,
          },
        ],
      } as StorefrontCatalogProductSource,
      baseUrl,
    );
  });
}
