import type { SQLiteDatabase } from "expo-sqlite"
import type { SecureStoreOptions } from "expo-secure-store"

type DatabaseConnection = Pick<
  SQLiteDatabase,
  "closeAsync" | "execAsync" | "getAllAsync" | "getFirstAsync"
>

type SQLiteDriver<T extends DatabaseConnection> = {
  openDatabaseAsync: (name: string) => Promise<T>
  deleteDatabaseAsync: (name: string) => Promise<void>
  databaseExists: (name: string) => boolean
  databasePath: (name: string) => string
}

type EphemeralSQLiteDriver<T extends DatabaseConnection> = Pick<
  SQLiteDriver<T>,
  "openDatabaseAsync" | "deleteDatabaseAsync"
>

export function isExpoGoRuntime(executionEnvironment: string, expoGoConfig: unknown): boolean {
  return executionEnvironment === "storeClient" && expoGoConfig !== null && expoGoConfig !== undefined
}

type SecureStorage = {
  isAvailableAsync: () => Promise<boolean>
  getItemAsync: (key: string) => Promise<string | null>
  setItemAsync: (key: string, value: string, options?: SecureStoreOptions) => Promise<void>
}

type OpenEncryptedDatabaseOptions<T extends DatabaseConnection> = {
  sqlite: SQLiteDriver<T>
  secureStorage: SecureStorage
  secureStoreOptions: SecureStoreOptions
  keyName: string
  encryptedDatabaseName: string
  legacyDatabaseName: string
  generateKey: () => Promise<string>
}

function assertKey(key: string): void {
  if (!/^[\da-f]{64}$/i.test(key)) {
    throw new Error("La clave de cifrado de la base local no es válida.")
  }
}

async function assertCipherEnabled(database: DatabaseConnection): Promise<void> {
  const cipher = await database.getFirstAsync<{ cipher_version: string }>("PRAGMA cipher_version")
  if (!cipher?.cipher_version) {
    throw new Error("Este build no incluye SQLCipher. Instala un build nativo actualizado para proteger los datos locales.")
  }
}

async function unlockDatabase(database: DatabaseConnection, key: string): Promise<void> {
  assertKey(key)
  await assertCipherEnabled(database)
  await database.execAsync(`PRAGMA key = "x'${key}'";`)
  await database.execAsync("PRAGMA cipher_memory_security = ON;")
  await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version")
}

async function removeIfExists<T extends DatabaseConnection>(sqlite: SQLiteDriver<T>, databaseName: string): Promise<void> {
  if (sqlite.databaseExists(databaseName)) await sqlite.deleteDatabaseAsync(databaseName)
}

export async function openEphemeralDatabase<T extends DatabaseConnection>(
  sqlite: EphemeralSQLiteDriver<T>,
  legacyDatabaseName?: string,
): Promise<T> {
  if (legacyDatabaseName) await sqlite.deleteDatabaseAsync(legacyDatabaseName)
  return sqlite.openDatabaseAsync(":memory:")
}

async function encryptLegacyDatabase<T extends DatabaseConnection>(
  sqlite: SQLiteDriver<T>,
  secureStorage: SecureStorage,
  secureStoreOptions: SecureStoreOptions,
  database: DatabaseConnection,
  key: string,
  keyName: string,
  encryptedDatabaseName: string,
  legacyDatabaseName: string,
  saveKey: boolean,
): Promise<T> {
  let encryptedDatabase: T | null = null

  try {
    await assertCipherEnabled(database)
    const tables = await database.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
    )

    if (tables.length > 0) {
      await removeIfExists(sqlite, encryptedDatabaseName)
      const encryptedPath = sqlite.databasePath(encryptedDatabaseName).replaceAll("'", "''")
      await database.execAsync(
        `ATTACH DATABASE '${encryptedPath}' AS encrypted KEY "x'${key}'";`,
      )
      try {
        await database.getFirstAsync<{ result: number }>(
          "SELECT sqlcipher_export('encrypted') AS result",
        )
      } finally {
        await database.execAsync("DETACH DATABASE encrypted;")
      }
    }

    await database.closeAsync()
    encryptedDatabase = await sqlite.openDatabaseAsync(encryptedDatabaseName)
    await unlockDatabase(encryptedDatabase, key)

    const integrity = await encryptedDatabase.getFirstAsync<{ integrity_check: string }>(
      "PRAGMA integrity_check",
    )
    if (integrity?.integrity_check !== "ok") {
      throw new Error("La verificación de integridad de la base cifrada falló.")
    }

    if (saveKey) {
      await secureStorage.setItemAsync(keyName, key, secureStoreOptions)
    }

    await removeIfExists(sqlite, legacyDatabaseName)
    return encryptedDatabase
  } catch (error) {
    await database.closeAsync().catch(() => undefined)
    if (encryptedDatabase) await encryptedDatabase.closeAsync().catch(() => undefined)
    await removeIfExists(sqlite, encryptedDatabaseName).catch(() => undefined)
    throw error
  }
}

export async function openEncryptedDatabase<T extends DatabaseConnection>({
  sqlite,
  secureStorage,
  secureStoreOptions,
  keyName,
  encryptedDatabaseName,
  legacyDatabaseName,
  generateKey,
}: OpenEncryptedDatabaseOptions<T>): Promise<T> {
  if (!(await secureStorage.isAvailableAsync())) {
    throw new Error("SecureStore no está disponible; se canceló la apertura para no guardar datos locales sin cifrado.")
  }

  const storedKey = await secureStorage.getItemAsync(keyName)
  const encryptedDatabaseExists = sqlite.databaseExists(encryptedDatabaseName)
  const legacyDatabaseExists = sqlite.databaseExists(legacyDatabaseName)

  if (storedKey && encryptedDatabaseExists) {
    const database = await sqlite.openDatabaseAsync(encryptedDatabaseName)
    try {
      await unlockDatabase(database, storedKey)
      await removeIfExists(sqlite, legacyDatabaseName)
      return database
    } catch (error) {
      await database.closeAsync().catch(() => undefined)
      throw error
    }
  }

  if (!storedKey && encryptedDatabaseExists && !legacyDatabaseExists) {
    throw new Error("Falta la clave segura de la base local; se conservaron los datos y se bloqueó su reemplazo.")
  }

  const key = storedKey ?? await generateKey()
  assertKey(key)
  const source = legacyDatabaseExists
    ? await sqlite.openDatabaseAsync(legacyDatabaseName)
    : await sqlite.openDatabaseAsync(encryptedDatabaseName)

  return encryptLegacyDatabase(
    sqlite,
    secureStorage,
    secureStoreOptions,
    source,
    key,
    keyName,
    encryptedDatabaseName,
    legacyDatabaseName,
    !storedKey,
  )
}