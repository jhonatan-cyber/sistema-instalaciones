import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { isExpoGoRuntime, openEncryptedDatabase, openEphemeralDatabase } from "./encrypted-database.ts"

const databaseKey = "a".repeat(64)

class FakeDatabase {
  readonly statements: string[] = []
  readonly tables: { name: string }[]
  readonly cipherEnabled: boolean
  closed = false

  constructor(tables: { name: string }[], cipherEnabled = true) {
    this.tables = tables
    this.cipherEnabled = cipherEnabled
  }

  async closeAsync() {
    this.closed = true
  }

  async execAsync(query: string) {
    this.statements.push(query)
  }

  async getAllAsync<T>(query: string): Promise<T[]> {
    if (query.includes("sqlite_master")) return this.tables as T[]
    return []
  }

  async getFirstAsync<T>(query: string): Promise<T | null> {
    this.statements.push(query)
    if (query === "PRAGMA cipher_version") {
      return (this.cipherEnabled ? { cipher_version: "4.8.0" } : null) as T | null
    }
    if (query === "PRAGMA user_version") return { user_version: 5 } as T
    if (query.includes("sqlcipher_export")) return { result: 1 } as T
    if (query === "PRAGMA integrity_check") return { integrity_check: "ok" } as T
    return null
  }
}

function makeDependencies({
  legacyExists = true,
  encryptedExists = false,
  tables = [{ name: "mobile_operations" }],
  cipherEnabled = true,
  storedKey = null,
}: {
  legacyExists?: boolean
  encryptedExists?: boolean
  tables?: { name: string }[]
  cipherEnabled?: boolean
  storedKey?: string | null
} = {}) {
  const files = new Set<string>()
  if (legacyExists) files.add("legacy.db")
  if (encryptedExists) files.add("encrypted.db")
  const legacyDatabase = new FakeDatabase(tables, cipherEnabled)
  const encryptedDatabase = new FakeDatabase(tables)
  const secureValues = new Map<string, string>()
  if (storedKey) secureValues.set("database-key", storedKey)
  const deleted: string[] = []
  const dependencies = {
    sqlite: {
      openDatabaseAsync: async (name: string) => {
        files.add(name)
        return name === "legacy.db" ? legacyDatabase : encryptedDatabase
      },
      deleteDatabaseAsync: async (name: string) => {
        files.delete(name)
        deleted.push(name)
      },
      databaseExists: (name: string) => files.has(name),
      databasePath: (name: string) => name,
    },
    secureStorage: {
      isAvailableAsync: async () => true,
      getItemAsync: async (key: string) => secureValues.get(key) ?? null,
      setItemAsync: async (key: string, value: string) => {
        secureValues.set(key, value)
      },
    },
    secureStoreOptions: {},
    keyName: "database-key",
    encryptedDatabaseName: "encrypted.db",
    legacyDatabaseName: "legacy.db",
    generateKey: async () => databaseKey,
  }

  return { dependencies, encryptedDatabase, files, legacyDatabase, secureValues, deleted }
}

describe("encrypted mobile database", () => {
  it("identifies Expo Go without treating development builds as Expo Go", () => {
    assert.equal(isExpoGoRuntime("storeClient", {}), true)
    assert.equal(isExpoGoRuntime("storeClient", null), false)
    assert.equal(isExpoGoRuntime("standalone", {}), false)
  })

  it("removes a persistent web database before opening an in-memory database", async () => {
    const calls: string[] = []
    const database = new FakeDatabase([])

    const opened = await openEphemeralDatabase(
      {
        deleteDatabaseAsync: async (name) => {
          calls.push(`delete:${name}`)
        },
        openDatabaseAsync: async (name) => {
          calls.push(`open:${name}`)
          return database
        },
      },
      "somme-mobile.db",
    )

    assert.equal(opened, database)
    assert.deepEqual(calls, ["delete:somme-mobile.db", "open::memory:"])
  })

  it("opens an in-memory database without deleting persistent data when no legacy name is provided", async () => {
    const calls: string[] = []
    const database = new FakeDatabase([])

    const opened = await openEphemeralDatabase(
      {
        deleteDatabaseAsync: async (name) => {
          calls.push(`delete:${name}`)
        },
        openDatabaseAsync: async (name) => {
          calls.push(`open:${name}`)
          return database
        },
      },
      undefined,
    )

    assert.equal(opened, database)
    assert.deepEqual(calls, ["open::memory:"])
  })

  it("exports existing offline data before deleting the plaintext database", async () => {
    const state = makeDependencies()

    const database = await openEncryptedDatabase(state.dependencies)

    assert.equal(database, state.encryptedDatabase)
    assert.equal(state.legacyDatabase.closed, true)
    assert.equal(state.legacyDatabase.statements.some((query) => query.includes("sqlcipher_export")), true)
    assert.equal(state.encryptedDatabase.statements.some((query) => query.includes("PRAGMA key")), true)
    assert.equal(state.secureValues.get("database-key"), databaseKey)
    assert.deepEqual(state.deleted, ["legacy.db"])
  })

  it("fails closed and preserves the plaintext source when SQLCipher is missing", async () => {
    const state = makeDependencies({ cipherEnabled: false })

    await assert.rejects(openEncryptedDatabase(state.dependencies), /no incluye SQLCipher/)

    assert.equal(state.files.has("legacy.db"), true)
    assert.equal(state.secureValues.has("database-key"), false)
    assert.deepEqual(state.deleted, [])
  })

  it("does not replace an encrypted database when its SecureStore key is missing", async () => {
    const state = makeDependencies({ legacyExists: false, encryptedExists: true })

    await assert.rejects(openEncryptedDatabase(state.dependencies), /Falta la clave segura/)

    assert.equal(state.files.has("encrypted.db"), true)
    assert.deepEqual(state.deleted, [])
  })

  it("reuses the existing SecureStore key for an encrypted database", async () => {
    const state = makeDependencies({
      legacyExists: false,
      encryptedExists: true,
      storedKey: databaseKey,
    })

    await openEncryptedDatabase(state.dependencies)

    assert.equal(state.encryptedDatabase.statements.some((query) => query.includes("PRAGMA key")), true)
    assert.equal(state.secureValues.get("database-key"), databaseKey)
    assert.deepEqual(state.deleted, [])
  })
})