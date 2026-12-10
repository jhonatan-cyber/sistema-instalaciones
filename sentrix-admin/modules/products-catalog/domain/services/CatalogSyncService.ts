import type {
  ProductSnapshotInput,
  NormalizedPhotos,
  ProductCatalog,
  BranchInventory,
} from "../entities/Product"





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





export async function upsertCatalogFromProduct(
  catalogRepo: ICatalogRepository,
  input: ProductSnapshotInput,
  existingCatalogId?: string | null,
): Promise<{ catalog: ProductCatalog; created: boolean }> {
  const normalizedImages = normalizeProductPhotos(input.photo, input.photos)
  const catalogData = transformSnapshotToCatalogData(input, normalizedImages)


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




export function calculateAggregatedStock(
  products: Array<{ stock: number; active: boolean }>,
): { stock: number; hasActiveProducts: boolean } {
  const stock = products.reduce((total, product) => {
    return total + (product.active ? product.stock : 0)
  }, 0)
  const hasActiveProducts = products.some((product) => product.active)

  return { stock, hasActiveProducts }
}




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




export function determineCatalogState(
  activeProducts: Array<{ [key: string]: unknown }>,
): boolean {
  return activeProducts.length > 0
}




export function getBranchFilter(branchId: string | null | undefined): {
  branchId: string | null
} {
  return branchId ? { branchId } : { branchId: null }
}