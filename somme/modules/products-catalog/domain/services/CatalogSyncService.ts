import type {
  ProductSnapshotInput,
  NormalizedPhotos,
  ProductCatalog,
  BranchInventory,
} from "../entities/Product"

/**
 * Port interface for catalog persistence operations.
 * This abstracts any database/ORM details from the domain service.
 */
export interface ICatalogRepository {
  findByCode(code: string): Promise<ProductCatalog | null>
  findById(id: string): Promise<ProductCatalog | null>
  create(data: Omit<ProductCatalog, "id" | "createdAt" | "updatedAt">): Promise<ProductCatalog>
  update(
    id: string,
    data: Partial<Omit<ProductCatalog, "id" | "createdAt" | "updatedAt">>,
  ): Promise<ProductCatalog>
}

export interface IBranchInventoryRepository {
  findByCatalogId(catalogProductId: string, branchId: string | null): Promise<BranchInventory | null>
  upsert(
    catalogProductId: string,
    branchId: string | null,
    stock: number,
    status: "active" | "inactive",
  ): Promise<BranchInventory>
}

/**
 * Normalize product photos - pure business logic for handling photo arrays
 */
export function normalizeProductPhotos(
  photo: string | null | undefined,
  photos: string[] | null | undefined,
): NormalizedPhotos {
  const normalizedPhotos = Array.isArray(photos)
    ? photos.filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    : []
  const primaryPhoto = photo ?? normalizedPhotos[0] ?? null

  return {
    photo: primaryPhoto,
    photos: primaryPhoto
      ? Array.from(new Set([primaryPhoto, ...normalizedPhotos]))
      : normalizedPhotos,
  }
}

/**
 * Transform snapshot input to catalog data format
 */
export function transformSnapshotToCatalogData(
  input: ProductSnapshotInput,
  normalizedImages: NormalizedPhotos,
): Omit<ProductCatalog, "id" | "createdAt" | "updatedAt"> {
  return {
    code: input.code,
    name: input.name,
    categoryId: input.categoryId,
    purchasePrice: input.purchasePrice,
    salePrice: input.salePrice,
    minimumStock: input.minimumStock,
    unit: input.unit,
    supplierId: input.supplierId ?? null,
    brandId: input.brandId ?? null,
    brandText: input.brandText ?? null,
    model: input.model ?? null,
    description: input.description ?? null,
    photo: normalizedImages.photo,
    photos: normalizedImages.photos,
    active: input.active ?? true,
  }
}

/**
 * Upsert catalog from product snapshot - business logic
 * Returns the catalog ID and whether it was created or updated
 */
export async function upsertCatalogFromProduct(
  catalogRepo: ICatalogRepository,
  input: ProductSnapshotInput,
  existingCatalogId?: string | null,
): Promise<{ catalog: ProductCatalog; created: boolean }> {
  const normalizedImages = normalizeProductPhotos(input.photo, input.photos)
  const catalogData = transformSnapshotToCatalogData(input, normalizedImages)

  // Check for existing catalog by ID or code
  const existingCatalog = existingCatalogId
    ? await catalogRepo.findById(existingCatalogId)
    : await catalogRepo.findByCode(input.code)

  if (existingCatalog) {
    const updated = await catalogRepo.update(existingCatalog.id, catalogData)
    return { catalog: updated, created: false }
  }

  const created = await catalogRepo.create(catalogData)
  return { catalog: created, created: true }
}

/**
 * Calculate aggregated stock from legacy products
 */
export function calculateAggregatedStock(
  products: Array<{ stock: number; active: boolean }>,
): { stock: number; hasActiveProducts: boolean } {
  const stock = products.reduce((total, product) => {
    return total + (product.active ? product.stock : 0)
  }, 0)
  const hasActiveProducts = products.some((product) => product.active)

  return { stock, hasActiveProducts }
}

/**
 * Sync branch inventory from legacy products - business logic
 */
export async function syncCatalogBranchInventory(
  inventoryRepo: IBranchInventoryRepository,
  products: Array<{ stock: number; active: boolean }>,
  catalogProductId: string,
  branchId: string | null | undefined,
): Promise<BranchInventory> {
  const { stock, hasActiveProducts } = calculateAggregatedStock(products)
  const status = hasActiveProducts ? "active" : "inactive"

  return inventoryRepo.upsert(
    catalogProductId,
    branchId ?? null,
    stock,
    status,
  )
}

/**
 * Determine if catalog should be active based on legacy products
 */
export function determineCatalogState(
  activeProducts: Array<{ [key: string]: unknown }>,
): boolean {
  return activeProducts.length > 0
}

/**
 * Get branch filter condition
 */
export function getBranchFilter(branchId: string | null | undefined): {
  branchId: string | null
} {
  return branchId ? { branchId } : { branchId: null }
}