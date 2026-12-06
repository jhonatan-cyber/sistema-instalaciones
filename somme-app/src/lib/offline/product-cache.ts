import type { SQLiteDatabase } from "expo-sqlite"
import { getMobileDatabase } from "./database"
import type { MobileProduct } from "../../types/mobile"

export { cacheBranches, getCachedBranches } from "./branch-cache"

function removeCosts(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(removeCosts)
  if (!value || typeof value !== "object" || value instanceof Date) return value

  return Object.fromEntries(
    Object.entries(value).flatMap(([key, nestedValue]) =>
      ["purchasePrice", "unitCost", "costPrice", "profit", "margin"].includes(key)
        ? []
        : [[key, removeCosts(nestedValue)]],
    ),
  )
}

async function withDatabase<T>(callback: (database: SQLiteDatabase) => Promise<T>): Promise<T> {
  return callback(await getMobileDatabase())
}

export async function cacheProducts(
  ownerId: string,
  scopeKey: string,
  products: MobileProduct[],
): Promise<void> {
  if (!products.length) return
  const updatedAt = new Date().toISOString()

  await withDatabase(async (database) => {
    await database.withExclusiveTransactionAsync(async (transaction) => {
      for (const product of products) {
        await transaction.runAsync(
          `INSERT INTO mobile_products_cache (owner_id, scope_key, product_id, product_json, updated_at)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(owner_id, scope_key, product_id) DO UPDATE SET
            product_json = excluded.product_json,
            updated_at = excluded.updated_at`,
          ownerId,
          scopeKey,
          product.id,
          JSON.stringify(removeCosts(product)),
          updatedAt,
        )
      }
    })
  })
}

export async function getCachedProducts(ownerId: string, scopeKey: string): Promise<MobileProduct[]> {
  return withDatabase(async (database) => {
    const rows = await database.getAllAsync<{ product_json: string }>(
      "SELECT product_json FROM mobile_products_cache WHERE owner_id = ? AND scope_key = ? ORDER BY updated_at DESC",
      ownerId,
      scopeKey,
    )
    return rows.map(({ product_json }) => JSON.parse(product_json) as MobileProduct)
  })
}

