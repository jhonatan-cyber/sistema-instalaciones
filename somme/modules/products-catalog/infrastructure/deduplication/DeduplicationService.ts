/**
 * DeduplicationService - Infrastructure service for product catalog deduplication
 * Orchestrates domain logic and database operations
 *
 * LOCATION: infrastructure/ - This service contains data access logic which belongs
 * in the infrastructure layer, not application layer.
 */

import type { TransactionClient } from "../../domain/types/product-transaction"
import {
  CatalogForDeduplication,
  groupCatalogsByDeduplicationKey,
  pickCanonicalCatalog,
  getCatalogStock,
  getCatalogBranches,
  getCatalogScore,
} from "../../domain/services/DeduplicationDomain"
import { normalizeProductPhotos } from "../../domain/services/CatalogSyncService"
import { syncCatalogBranchInventory } from "../../domain/services/CatalogSyncService"

// ProductTx is now TransactionClient from domain/types
type ProductTx = TransactionClient

export interface DuplicateGroupPreview {
  groupKey: string
  canonicalCatalogId: string
  canonicalName: string
  duplicateCatalogIds: string[]
  duplicateNames: string[]
  totalCatalogs: number
  totalStock: number
  branchIds: string[]
}

export interface ConsolidateResult {
  mergedCatalogs: number
  mergedGroups: string[]
}

/**
 * Fetch catalog with full relations for deduplication
 */
async function fetchCatalogForDeduplication(
  tx: ProductTx,
  id: string,
): Promise<CatalogForDeduplication | null> {
const catalog = (await tx.productCatalog.findUnique({
    where: { id },
    include: {
      brand: { select: { name: true } },
      sourceProducts: {
        select: {
          id: true,
          branchId: true,
          stock: true,
          active: true,
          categoryId: true,
          parentId: true,
        },
      },
      inventories: {
        select: {
          id: true,
          branchId: true,
          stock: true,
          status: true,
        },
      },
      _count: {
        select: {
          sourceProducts: true,
          saleItems: true,
          purchaseItems: true,
          quotationItems: true,
          stockEntries: true,
          withdrawals: true,
          transferItems: true,
          storeOrderItems: true,
          inventories: true,
        },
      },
    },
  })) as unknown as CatalogForDeduplication | null

  if (!catalog) return null

  return {
    id: catalog.id,
    code: catalog.code,
    name: catalog.name,
    categoryId: catalog.categoryId,
    brandId: catalog.brandId,
    brandText: catalog.brandText,
    model: catalog.model,
    description: catalog.description,
    photo: catalog.photo,
    photos: catalog.photos ?? [],
    active: catalog.active,
    createdAt: catalog.createdAt,
    brand: catalog.brand,
    sourceProducts: catalog.sourceProducts,
    inventories: catalog.inventories,
    _count: catalog._count,
    purchasePrice: catalog.purchasePrice,
    salePrice: catalog.salePrice,
    minimumStock: catalog.minimumStock,
    unit: catalog.unit,
    supplierId: catalog.supplierId,
  }
}

/**
 * Merge branch inventories from duplicate to canonical
 */
type BranchInventoryRecord = {
  id: string
  branchId: string | null
  stock: number
  status: string
}

async function mergeBranchInventories(
  tx: ProductTx,
  canonicalId: string,
  duplicateId: string,
): Promise<void> {
  const duplicateInventories = (await tx.productBranchInventory.findMany({
    where: { productCatalogId: duplicateId },
    select: { id: true, branchId: true, stock: true, status: true },
  })) as unknown as BranchInventoryRecord[]

  for (const inventory of duplicateInventories) {
    const branchWhere = inventory.branchId
      ? { branchId: inventory.branchId }
      : { branchId: null }
    const existing = (await tx.productBranchInventory.findFirst({
      where: { productCatalogId: canonicalId, ...branchWhere },
      select: { id: true, stock: true, status: true },
    })) as unknown as BranchInventoryRecord | null

    if (existing) {
      await tx.productBranchInventory.update({
        where: { id: existing.id },
        data: {
          stock: existing.stock + inventory.stock,
          status:
            existing.status === "active" || inventory.status === "active"
              ? "active"
              : "inactive",
        },
      })
      await tx.productBranchInventory.delete({ where: { id: inventory.id } })
      continue
    }

    await tx.productBranchInventory.update({
      where: { id: inventory.id },
      data: { productCatalogId: canonicalId },
    })
  }
}

/**
 * Reassign all relations from duplicate to canonical
 */
async function reassignCatalogRelations(
  tx: ProductTx,
  canonicalId: string,
  duplicateId: string,
): Promise<void> {
   
  await Promise.all([
    tx.product.updateMany({
      where: { catalogProductId: duplicateId },
      data: { catalogProductId: canonicalId },
    }),
    tx.saleItem.updateMany({
      where: { productCatalogId: duplicateId },
      data: { productCatalogId: canonicalId },
    }),
    tx.storeOrderItem.updateMany({
      where: { productCatalogId: duplicateId },
      data: { productCatalogId: canonicalId },
    }),
    tx.purchaseItem.updateMany({
      where: { productCatalogId: duplicateId },
      data: { productCatalogId: canonicalId },
    }),
    tx.quotationItem.updateMany({
      where: { productCatalogId: duplicateId },
      data: { productCatalogId: canonicalId },
    }),
    tx.withdrawal.updateMany({
      where: { productCatalogId: duplicateId },
      data: { productCatalogId: canonicalId },
    }),
    tx.stockEntry.updateMany({
      where: { productCatalogId: duplicateId },
      data: { productCatalogId: canonicalId },
    }),
    tx.stockTransferItem.updateMany({
      where: { productCatalogId: duplicateId },
      data: { productCatalogId: canonicalId },
    }),
  ])
}

/**
 * Merge a duplicate catalog into canonical
 */
async function mergeDuplicateCatalogIntoCanonical(
  tx: ProductTx,
  canonicalId: string,
  duplicateId: string,
): Promise<void> {
  const [canonical, duplicate] = await Promise.all([
    fetchCatalogForDeduplication(tx, canonicalId),
    fetchCatalogForDeduplication(tx, duplicateId),
  ])

  if (!canonical || !duplicate) return

  await reassignCatalogRelations(tx, canonical.id, duplicate.id)
  await mergeBranchInventories(tx, canonical.id, duplicate.id)

  // Merge snapshots in domain (imported)
  const { mergeCatalogSnapshots } = await import("../../domain/services/DeduplicationDomain")
  const snapshot = mergeCatalogSnapshots(canonical, duplicate)

   
  await tx.productCatalog.update({
    where: { id: canonical.id },
    data: snapshot,
  })

  // Sync branch inventories
  const branchIds = (await tx.product.findMany({
    where: { catalogProductId: canonical.id },
    distinct: ["branchId"],
    select: { branchId: true },
  })) as unknown as Array<{ branchId: string | null }>

  for (const branch of branchIds) {
    // Get all products for this branch to calculate aggregated stock
    const products = (await tx.product.findMany({
      where: { catalogProductId: canonical.id, branchId: branch.branchId },
      select: { stock: true, active: true },
    })) as unknown as Array<{ stock: number; active: boolean }>
    const { calculateAggregatedStock } = await import("../../domain/services/CatalogSyncService")
    const { stock, hasActiveProducts } = calculateAggregatedStock(products)
    const status = hasActiveProducts ? "active" : "inactive"

    await tx.productBranchInventory.upsert({
      where: {
        id: `${canonical.id}-${branch.branchId ?? "null"}`,
      },
      create: {
        productCatalogId: canonical.id,
        branchId: branch.branchId,
        stock,
        status,
      },
      update: {
        stock,
        status,
      },
    })
  }

  await tx.productCatalog.delete({ where: { id: duplicate.id } })
}

/**
 * Get duplicate groups for preview
 */
export async function getDuplicateGroups(tx: ProductTx): Promise<DuplicateGroupPreview[]> {
  const catalogs = (await tx.productCatalog.findMany({
    where: { active: true },
    include: {
      brand: { select: { name: true } },
      sourceProducts: {
        select: {
          id: true,
          branchId: true,
          stock: true,
          active: true,
          categoryId: true,
          parentId: true,
        },
      },
      inventories: {
        select: {
          id: true,
          branchId: true,
          stock: true,
          status: true,
        },
      },
      _count: {
        select: {
          sourceProducts: true,
          saleItems: true,
          purchaseItems: true,
          quotationItems: true,
          stockEntries: true,
          withdrawals: true,
          transferItems: true,
          storeOrderItems: true,
          inventories: true,
        },
      },
    },
  })) as unknown as CatalogForDeduplication[]

  const grouped: Map<string, CatalogForDeduplication[]> = groupCatalogsByDeduplicationKey(catalogs)

  return Array.from(grouped.entries())
    .filter(([, group]) => group.length > 1)
    .map(([groupKey, group]) => {
      const canonical = pickCanonicalCatalog(group)
      const duplicates = group.filter((catalog: CatalogForDeduplication) => catalog.id !== canonical.id)

      return {
        groupKey,
        canonicalCatalogId: canonical.id,
        canonicalName: canonical.name,
        duplicateCatalogIds: duplicates.map((catalog: CatalogForDeduplication) => catalog.id),
        duplicateNames: duplicates.map((catalog: CatalogForDeduplication) => catalog.name),
        totalCatalogs: catalogs.length,
        totalStock: catalogs.reduce((total: number, catalog: CatalogForDeduplication) => total + getCatalogStock(catalog), 0),
        branchIds: Array.from(new Set(catalogs.flatMap(getCatalogBranches))),
      }
    })
}

/**
 * Preview duplicate product catalogs
 */
export async function previewDuplicateProductCatalogs(
  tx: ProductTx,
): Promise<DuplicateGroupPreview[]> {
  return getDuplicateGroups(tx)
}

/**
 * Consolidate duplicate product catalogs
 */
export async function consolidateDuplicateProductCatalogs(
  tx: ProductTx,
  options: { approvedGroupKeys?: string[] } = {},
): Promise<ConsolidateResult> {
  const groups = await getDuplicateGroups(tx)
  const approvedGroupKeys = options.approvedGroupKeys
    ? new Set(options.approvedGroupKeys)
    : null

  let mergedCatalogs = 0
  const mergedGroups: string[] = []

  for (const group of groups) {
    if (approvedGroupKeys && !approvedGroupKeys.has(group.groupKey)) continue

    for (const duplicateId of group.duplicateCatalogIds) {
      await mergeDuplicateCatalogIntoCanonical(tx, group.canonicalCatalogId, duplicateId)
      mergedCatalogs++
    }

    mergedGroups.push(group.groupKey)
  }

  return { mergedCatalogs, mergedGroups }
}
