import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { createSessionStorage } from "./session-storage.ts"

describe("session storage", () => {
  it("persists web sessions in browser storage without calling SecureStore", async () => {
    const values = new Map<string, string>()
    const browserStorage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    }
    const secureStore = {
      isAvailableAsync: async () => false,
      getItemAsync: async () => {
        throw new Error("SecureStore must not be used on web")
      },
      setItemAsync: async () => {
        throw new Error("SecureStore must not be used on web")
      },
      deleteItemAsync: async () => {
        throw new Error("SecureStore must not be used on web")
      },
    }
    const storage = createSessionStorage(true, secureStore, () => browserStorage)

    assert.equal(await storage.isAvailableAsync(), true)
    await storage.setItemAsync("session-token", "token-1")
    assert.equal(await storage.getItemAsync("session-token"), "token-1")
    await storage.deleteItemAsync("session-token")
    assert.equal(await storage.getItemAsync("session-token"), null)
  })

  it("reports unavailable browser storage instead of silently losing a session", async () => {
    const secureStore = {
      isAvailableAsync: async () => true,
      getItemAsync: async () => null,
      setItemAsync: async () => undefined,
      deleteItemAsync: async () => undefined,
    }
    const storage = createSessionStorage(true, secureStore, () => null)

    assert.equal(await storage.isAvailableAsync(), false)
    await assert.rejects(storage.setItemAsync("session-token", "token-1"))
  })
})