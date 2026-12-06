import type { SQLiteDatabase } from "expo-sqlite"
import { getMobileDatabase } from "./database"
import type { MobileCategory } from "../../types/mobile"

async function withDatabase<T>(callback: (database: SQLiteDatabase) => Promise<T>): Promise<T> {
  return callback(await getMobileDatabase())
}

export async function cacheCategories(ownerId: string, categories: MobileCategory[]): Promise<void> {
  const updatedAt = new Date().toISOString()

  await withDatabase(async (database) => {
    await database.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync("DELETE FROM mobile_categories_cache WHERE owner_id = ?", ownerId)
      for (const category of categories) {
        await transaction.runAsync(
          `INSERT INTO mobile_categories_cache (owner_id, category_id, category_json, updated_at)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(owner_id, category_id) DO UPDATE SET
            category_json = excluded.category_json,
            updated_at = excluded.updated_at`,
          ownerId,
          category.id,
          JSON.stringify(category),
          updatedAt,
        )
      }
    })
  })
}

export async function getCachedCategories(ownerId: string): Promise<MobileCategory[]> {
  return withDatabase(async (database) => {
    const rows = await database.getAllAsync<{ category_json: string }>(
      "SELECT category_json FROM mobile_categories_cache WHERE owner_id = ?",
      ownerId,
    )
    return rows
      .map(({ category_json }) => JSON.parse(category_json) as MobileCategory)
      .sort((first, second) => first.name.localeCompare(second.name))
  })
}