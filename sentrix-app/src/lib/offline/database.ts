import { File } from "expo-file-system"
import * as Crypto from "expo-crypto"
import Constants from "expo-constants"
import * as SecureStore from "expo-secure-store"
import * as SQLite from "expo-sqlite"
import type { SQLiteDatabase } from "expo-sqlite"
import { Platform } from "react-native"
import { isExpoGoRuntime, openEncryptedDatabase, openEphemeralDatabase } from "./encrypted-database"

const LEGACY_DATABASE_NAME = "somme-mobile.db"
const ENCRYPTED_DATABASE_NAME = "somme-mobile-secure.db"
const DATABASE_KEY_NAME = "somme.mobile.database-key.v1"

let databasePromise: Promise<SQLiteDatabase> | null = null

function nativeDatabaseExists(databaseName: string): boolean {
  const directory = SQLite.defaultDatabaseDirectory
  if (typeof directory !== "string") return false
  const path = directory.replace(/\/+$/, "")
  return new File(`file://${path}/${databaseName}`).exists
}

async function openMobileDatabase(): Promise<SQLiteDatabase> {
  if (
    Platform.OS === "web" ||
    isExpoGoRuntime(Constants.executionEnvironment, Constants.expoGoConfig)
  ) {
    return openEphemeralDatabase(
      {
        openDatabaseAsync: (name) => SQLite.openDatabaseAsync(name),
        deleteDatabaseAsync: (name) => SQLite.deleteDatabaseAsync(name),
      },
      Platform.OS === "web" ? LEGACY_DATABASE_NAME : undefined,
    )
  }

  return openEncryptedDatabase({
    sqlite: {
      openDatabaseAsync: (name) => SQLite.openDatabaseAsync(name),
      deleteDatabaseAsync: (name) => SQLite.deleteDatabaseAsync(name),
      databaseExists: nativeDatabaseExists,
      databasePath: (name) => `${String(SQLite.defaultDatabaseDirectory).replace(/\/+$/, "")}/${name}`,
    },
    secureStorage: SecureStore,
    secureStoreOptions: {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    },
    keyName: DATABASE_KEY_NAME,
    encryptedDatabaseName: ENCRYPTED_DATABASE_NAME,
    legacyDatabaseName: LEGACY_DATABASE_NAME,
    generateKey: async () =>
      Array.from(await Crypto.getRandomBytesAsync(32), (byte) => byte.toString(16).padStart(2, "0")).join(""),
  })
}

export function getMobileDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openMobileDatabase()
      .then(async (database) => {
        await database.execAsync(`
          ${Platform.OS === "web" ? "" : "PRAGMA journal_mode = WAL;"}
          PRAGMA foreign_keys = ON;
          PRAGMA secure_delete = ON;
          PRAGMA temp_store = MEMORY;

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

          CREATE TABLE IF NOT EXISTS mobile_learning_progress (
            owner_id TEXT NOT NULL,
            guide_id TEXT NOT NULL,
            completed_steps_json TEXT NOT NULL DEFAULT '[]',
            updated_at TEXT NOT NULL,
            PRIMARY KEY(owner_id, guide_id)
          );

          CREATE TABLE IF NOT EXISTS mobile_technical_visit_reports (
            owner_id TEXT NOT NULL,
            report_id TEXT NOT NULL,
            payload_json TEXT NOT NULL,
            sync_status TEXT NOT NULL DEFAULT 'pending'
              CHECK (sync_status IN ('pending', 'synced', 'deleted')),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            PRIMARY KEY(owner_id, report_id)
          );

          CREATE INDEX IF NOT EXISTS mobile_technical_visit_reports_owner_updated_idx
            ON mobile_technical_visit_reports(owner_id, updated_at);
        `)

        const branchCacheColumns = await database.getAllAsync<{ name: string }>(
          "PRAGMA table_info(mobile_branches_cache)",
        )
        if (!branchCacheColumns.some(({ name }) => name === "branch_json")) {
          await database.execAsync(
            "ALTER TABLE mobile_branches_cache ADD COLUMN branch_json TEXT NOT NULL DEFAULT '{}'",
          )
        }
        const technicalVisitColumns = await database.getAllAsync<{ name: string }>(
          "PRAGMA table_info(mobile_technical_visit_reports)",
        )
        if (!technicalVisitColumns.some(({ name }) => name === "sync_status")) {
          await database.execAsync(
            "ALTER TABLE mobile_technical_visit_reports ADD COLUMN sync_status TEXT NOT NULL DEFAULT 'pending'",
          )
        }
        await database.execAsync("PRAGMA user_version = 8;")
        return database
      })
      .catch((error: unknown) => {
        databasePromise = null
        throw error
      })
  }

  return databasePromise
}