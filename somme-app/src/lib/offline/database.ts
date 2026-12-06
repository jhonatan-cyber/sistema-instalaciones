import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite"

const DATABASE_NAME = "somme-mobile.db"

let databasePromise: Promise<SQLiteDatabase> | null = null

export function getMobileDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openDatabaseAsync(DATABASE_NAME)
      .then(async (database) => {
        await database.execAsync(`
          PRAGMA journal_mode = WAL;
          PRAGMA foreign_keys = ON;

          CREATE TABLE IF NOT EXISTS mobile_operations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            owner_id TEXT NOT NULL,
            operation_id TEXT NOT NULL,
            operation_type TEXT NOT NULL,
            occurred_at TEXT NOT NULL,
            branch_id TEXT,
            payload_json TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending', 'syncing', 'synced', 'conflict', 'rejected')),
            attempts INTEGER NOT NULL DEFAULT 0,
            last_error TEXT,
            server_result_json TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            UNIQUE(owner_id, operation_id)
          );

          CREATE INDEX IF NOT EXISTS mobile_operations_owner_status_created_idx
            ON mobile_operations(owner_id, status, created_at);
          CREATE INDEX IF NOT EXISTS mobile_operations_owner_created_idx
            ON mobile_operations(owner_id, created_at);

          CREATE TABLE IF NOT EXISTS mobile_products_cache (
            owner_id TEXT NOT NULL,
            scope_key TEXT NOT NULL,
            product_id TEXT NOT NULL,
            product_json TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            PRIMARY KEY(owner_id, scope_key, product_id)
          );

          CREATE INDEX IF NOT EXISTS mobile_products_cache_scope_updated_idx
            ON mobile_products_cache(owner_id, scope_key, updated_at);

          CREATE TABLE IF NOT EXISTS mobile_categories_cache (
            owner_id TEXT NOT NULL,
            category_id TEXT NOT NULL,
            category_json TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            PRIMARY KEY(owner_id, category_id)
          );

          CREATE TABLE IF NOT EXISTS mobile_branches_cache (
            owner_id TEXT NOT NULL,
            branch_id TEXT NOT NULL,
            branch_name TEXT NOT NULL,
            branch_json TEXT NOT NULL DEFAULT '{}',
            updated_at TEXT NOT NULL,
            PRIMARY KEY(owner_id, branch_id)
          );

          CREATE TABLE IF NOT EXISTS mobile_branch_permissions_cache (
            owner_id TEXT PRIMARY KEY,
            permissions_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS mobile_brands_cache (
            owner_id TEXT NOT NULL,
            brand_id TEXT NOT NULL,
            brand_name TEXT NOT NULL,
            brand_json TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            PRIMARY KEY(owner_id, brand_id)
          );

          CREATE TABLE IF NOT EXISTS mobile_brand_permissions_cache (
            owner_id TEXT PRIMARY KEY,
            permissions_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS mobile_brand_assets_cache (
            owner_id TEXT NOT NULL,
            asset_path TEXT NOT NULL,
            asset_name TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            PRIMARY KEY(owner_id, asset_path)
          );
        `)

        const branchCacheColumns = await database.getAllAsync<{ name: string }>(
          "PRAGMA table_info(mobile_branches_cache)",
        )
        if (!branchCacheColumns.some(({ name }) => name === "branch_json")) {
          await database.execAsync(
            "ALTER TABLE mobile_branches_cache ADD COLUMN branch_json TEXT NOT NULL DEFAULT '{}'",
          )
        }
        await database.execAsync("PRAGMA user_version = 5;")
        return database
      })
      .catch((error: unknown) => {
        databasePromise = null
        throw error
      })
  }

  return databasePromise
}