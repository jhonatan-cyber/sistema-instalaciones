import type { SQLiteDatabase } from "expo-sqlite"
import { getMobileDatabase } from "./database"
import type { MobileBrand, MobileBrandAsset, MobileBrandPermissions } from "../../types/mobile"

type BrandCacheRow = { brand_id: string; brand_name: string; brand_json: string }
type PendingBrandOperation = { payload_json: string }

async function withDatabase<T>(callback: (database: SQLiteDatabase) => Promise<T>): Promise<T> {
  return callback(await getMobileDatabase())
}

function parseBrand(row: BrandCacheRow): MobileBrand {
  try {
    const brand = JSON.parse(row.brand_json) as MobileBrand
    if (brand && typeof brand.id === "string" && typeof brand.name === "string") return brand
  } catch {
    // Ignore damaged legacy cache entries.
  }
  return { id: row.brand_id, name: row.brand_name, logo: null, active: true, createdAt: "" }
}

async function upsertBrand(
  database: Pick<SQLiteDatabase, "runAsync">,
  ownerId: string,
  brand: MobileBrand,
  updatedAt: string,
): Promise<void> {
  await database.runAsync(
    `INSERT INTO mobile_brands_cache (owner_id, brand_id, brand_name, brand_json, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(owner_id, brand_id) DO UPDATE SET
      brand_name = excluded.brand_name,
      brand_json = excluded.brand_json,
      updated_at = excluded.updated_at`,
    ownerId,
    brand.id,
    brand.name,
    JSON.stringify(brand),
    updatedAt,
  )
}

export async function cacheManagedBrands(ownerId: string, brands: MobileBrand[]): Promise<void> {
  const updatedAt = new Date().toISOString()
  await withDatabase(async (database) => {
    const pendingOperations = await database.getAllAsync<PendingBrandOperation>(
      `SELECT payload_json FROM mobile_operations
      WHERE owner_id = ? AND operation_type LIKE 'brand.%' AND status != 'synced'`,
      ownerId,
    )
    const protectedBrandIds = new Set<string>()
    for (const operation of pendingOperations) {
      try {
        const payload = JSON.parse(operation.payload_json) as Record<string, unknown>
        const brandId = typeof payload.brandId === "string" ? payload.brandId : payload.id
        if (typeof brandId === "string") protectedBrandIds.add(brandId)
      } catch {
        // Keep processing valid pending operations when a legacy payload is malformed.
      }
    }

    await database.withExclusiveTransactionAsync(async (transaction) => {
      const existing = await transaction.getAllAsync<BrandCacheRow>(
        "SELECT brand_id, brand_name, brand_json FROM mobile_brands_cache WHERE owner_id = ?",
        ownerId,
      )
      const incomingIds = new Set(brands.map(({ id }) => id))
      for (const brand of brands) {
        if (!protectedBrandIds.has(brand.id)) await upsertBrand(transaction, ownerId, brand, updatedAt)
      }
      for (const row of existing) {
        if (!incomingIds.has(row.brand_id) && !protectedBrandIds.has(row.brand_id)) {
          await transaction.runAsync(
            "DELETE FROM mobile_brands_cache WHERE owner_id = ? AND brand_id = ?",
            ownerId,
            row.brand_id,
          )
        }
      }
    })
  })
}

export async function upsertCachedBrand(ownerId: string, brand: MobileBrand): Promise<void> {
  await withDatabase((database) => upsertBrand(database, ownerId, brand, new Date().toISOString()))
}

export async function removeCachedBrand(ownerId: string, brandId: string): Promise<void> {
  await withDatabase(async (database) => {
    await database.runAsync(
      "DELETE FROM mobile_brands_cache WHERE owner_id = ? AND brand_id = ?",
      ownerId,
      brandId,
    )
  })
}

export async function getCachedBrands(ownerId: string): Promise<MobileBrand[]> {
  return withDatabase(async (database) => {
    const rows = await database.getAllAsync<BrandCacheRow>(
      "SELECT brand_id, brand_name, brand_json FROM mobile_brands_cache WHERE owner_id = ?",
      ownerId,
    )
    return rows.map(parseBrand).sort((first, second) => first.name.localeCompare(second.name))
  })
}

export async function cacheBrandAssets(ownerId: string, assets: MobileBrandAsset[]): Promise<void> {
  const updatedAt = new Date().toISOString()
  await withDatabase(async (database) => {
    await database.withExclusiveTransactionAsync(async (transaction) => {
      const existing = await transaction.getAllAsync<{ asset_path: string }>(
        "SELECT asset_path FROM mobile_brand_assets_cache WHERE owner_id = ?",
        ownerId,
      )
      const incomingPaths = new Set(assets.map(({ path }) => path))
      for (const asset of assets) {
        await transaction.runAsync(
          `INSERT INTO mobile_brand_assets_cache (owner_id, asset_path, asset_name, updated_at)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(owner_id, asset_path) DO UPDATE SET
            asset_name = excluded.asset_name,
            updated_at = excluded.updated_at`,
          ownerId,
          asset.path,
          asset.name,
          updatedAt,
        )
      }
      for (const row of existing) {
        if (!incomingPaths.has(row.asset_path)) {
          await transaction.runAsync(
            "DELETE FROM mobile_brand_assets_cache WHERE owner_id = ? AND asset_path = ?",
            ownerId,
            row.asset_path,
          )
        }
      }
    })
  })
}

export async function getCachedBrandAssets(ownerId: string): Promise<MobileBrandAsset[]> {
  return withDatabase(async (database) => database.getAllAsync<MobileBrandAsset>(
    `SELECT asset_name AS name, asset_path AS path
    FROM mobile_brand_assets_cache
    WHERE owner_id = ?
    ORDER BY asset_name COLLATE NOCASE`,
    ownerId,
  ))
}

export async function cacheBrandPermissions(
  ownerId: string,
  permissions: MobileBrandPermissions,
): Promise<void> {
  await withDatabase(async (database) => {
    await database.runAsync(
      `INSERT INTO mobile_brand_permissions_cache (owner_id, permissions_json, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(owner_id) DO UPDATE SET
        permissions_json = excluded.permissions_json,
        updated_at = excluded.updated_at`,
      ownerId,
      JSON.stringify(permissions),
      new Date().toISOString(),
    )
  })
}

export async function getCachedBrandPermissions(ownerId: string): Promise<MobileBrandPermissions | null> {
  return withDatabase(async (database) => {
    const row = await database.getFirstAsync<{ permissions_json: string }>(
      "SELECT permissions_json FROM mobile_brand_permissions_cache WHERE owner_id = ?",
      ownerId,
    )
    if (!row) return null
    try {
      const permissions = JSON.parse(row.permissions_json) as MobileBrandPermissions
      if (
        typeof permissions.create === "boolean" &&
        typeof permissions.edit === "boolean" &&
        typeof permissions.delete === "boolean" &&
        typeof permissions.activate === "boolean" &&
        typeof permissions.deactivate === "boolean"
      ) return permissions
    } catch {
      return null
    }
    return null
  })
}

export async function clearCachedBrandPermissions(ownerId: string): Promise<void> {
  await withDatabase(async (database) => {
    await database.runAsync("DELETE FROM mobile_brand_permissions_cache WHERE owner_id = ?", ownerId)
  })
}