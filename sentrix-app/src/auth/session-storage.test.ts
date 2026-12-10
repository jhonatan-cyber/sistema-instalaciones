import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { createSessionStorage } from "./session-storage.ts"

describe("session storage", () => {
  it("keeps web sessions in memory and removes legacy browser values", async () => {
    const values = new Map<string, string>()
    values.set("session-token", "legacy-token")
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
    assert.equal(await storage.getItemAsync("session-token"), null)
    assert.equal(values.has("session-token"), false)
    await storage.setItemAsync("session-token", "token-1")
    assert.equal(await storage.getItemAsync("session-token"), "token-1")
    assert.equal(values.has("session-token"), false)
    assert.equal(await createSessionStorage(true, secureStore, () => browserStorage).getItemAsync("session-token"), null)
    await storage.deleteItemAsync("session-token")
    assert.equal(await storage.getItemAsync("session-token"), null)
  })

  it("allows an in-memory web session when browser storage is unavailable", async () => {
    const secureStore = {
      isAvailableAsync: async () => true,
      getItemAsync: async () => null,
      setItemAsync: async () => undefined,
      deleteItemAsync: async () => undefined,
    }
    const storage = createSessionStorage(true, secureStore, () => null)

    assert.equal(await storage.isAvailableAsync(), true)
    await storage.setItemAsync("session-token", "token-1")
    assert.equal(await storage.getItemAsync("session-token"), "token-1")
  })

  it("passes restricted SecureStore accessibility options on native", async () => {
    let receivedOptions: unknown
    const secureStore = {
      isAvailableAsync: async () => true,
      getItemAsync: async () => null,
      setItemAsync: async (_key: string, _value: string, options?: { keychainAccessible?: number }) => {
        receivedOptions = options
      },
      deleteItemAsync: async () => undefined,
    }
    const options = { keychainAccessible: 5 }
    const storage = createSessionStorage(false, secureStore, undefined, options)

    await storage.setItemAsync("session-token", "token-1")

    assert.equal(receivedOptions, options)
  })
})