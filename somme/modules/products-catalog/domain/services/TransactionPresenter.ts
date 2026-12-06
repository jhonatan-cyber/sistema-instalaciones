/**
 * Transaction Presenters - Pure domain logic for resolving product data in transactions
 * Migrated from lib/products/transaction-presenters.ts
 */

// ponytail: structural stand-in for Prisma.Decimal; domain must not import @prisma/client
type DecimalLike = { valueOf(): unknown };

/**
 * Transaction Presenters - Pure domain logic for resolving product data in transactions
 * Migrated from lib/products/transaction-presenters.ts
 */

export interface ProductLike {
  id: string;
  code?: string | null;
  name: string;
  brand?: string | null;
  model?: string | null;
  description?: string | null;
  photo?: string | null;
  photos?: string[] | null;
  purchasePrice?: (number | DecimalLike) | null;
  salePrice?: (number | DecimalLike) | null;
  unit?: string | null;
  minimumStock?: number | null;
  active?: boolean | null;
  stock?: number | null;
}

export function resolveTransactionProduct(
  product?: ProductLike | null,
  productCatalog?: ProductLike | null,
): ProductLike | null {
  if (!product && !productCatalog) {
    return null;
  }

  const base = product ?? productCatalog!;
  const catalog = productCatalog ?? null;

  return {
    ...base,
    code: catalog?.code ?? product?.code ?? null,
    name: catalog?.name ?? product?.name ?? base.name,
    brand: catalog?.brand ?? product?.brand ?? null,
    model: catalog?.model ?? product?.model ?? null,
    description: catalog?.description ?? product?.description ?? null,
    photo: catalog?.photo ?? product?.photo ?? null,
    photos:
      (catalog?.photos && catalog.photos.length > 0
        ? catalog.photos
        : product?.photos) ?? [],
    purchasePrice: catalog?.purchasePrice ?? product?.purchasePrice ?? null,
    salePrice: catalog?.salePrice ?? product?.salePrice ?? null,
    unit: catalog?.unit ?? product?.unit ?? null,
    minimumStock: catalog?.minimumStock ?? product?.minimumStock ?? null,
    active: catalog?.active ?? product?.active ?? null,
    stock: product?.stock ?? null,
  };
}

export function resolveTransactionProductName({
  product,
  productCatalog,
  productName,
  snapshotName,
  productId,
  fallback = "Producto no encontrado",
}: {
  product?: ProductLike | null;
  productCatalog?: ProductLike | null;
  productName?: string | null;
  /**
   * Nombre congelado en la linea de venta. Gana sobre el nombre vigente para
   * que renombrar un producto no reescriba ventas ya realizadas.
   */
  snapshotName?: string | null;
  productId?: string | null;
  fallback?: string;
}) {
  if (typeof snapshotName === "string" && snapshotName.trim().length > 0) {
    return snapshotName;
  }

  return (
    productCatalog?.name ??
    product?.name ??
    productName ??
    (productId ? `Producto ${productId}` : fallback)
  );
}

/**
 * Impone sobre el producto de la linea el nombre congelado en la operacion.
 *
 * Los dialogos, PDFs y exports leen `item.product.name`, asi que sobreescribir
 * ahi el nombre congelado hace que renombrar un producto no reescriba
 * transacciones ya realizadas, sin tocar cada consumidor.
 */
export function withFrozenProductName<
  T extends { name: string; } | null | undefined,
>(product: T, frozenName: string | null | undefined): T {
  if (
    !product ||
    typeof frozenName !== "string" ||
    frozenName.trim().length === 0
  ) {
    return product;
  }

  return { ...product, name: frozenName };
}
