import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  API_SERVER_STORAGE_KEY,
  createApiServerConfig,
  normalizeLocalApiUrl,
} from "./api-server-config.ts"

function makeStorage(initialValue: string | null = null) {
  const values = new Map<string, string>()
  if (initialValue) values.set(API_SERVER_STORAGE_KEY, initialValue)

  return {
    values,
    isAvailableAsync: async () => true,
    getItemAsync: async (key: string) => values.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => { values.set(key, value) },
  }
}

describe("local API server configuration", () => {
  it("normalizes private IPv4 origins and accepts local HTTP or HTTPS", () => {
    assert.equal(normalizeLocalApiUrl(" http://192.168.1.20:5000/ "), "http://192.168.1.20:5000")
    assert.equal(normalizeLocalApiUrl("https://10.12.0.8"), "https://10.12.0.8")
    assert.equal(normalizeLocalApiUrl("http://172.31.5.4:8000"), "http://172.31.5.4:8000")
  })

  it("rejects public, loopback, hostname, and malformed API URLs", () => {
    for (const apiUrl of [
      "http://8.8.8.8:5000",
      "http://127.0.0.1:5000",
      "http://localhost:5000",
      "http://192.168.1.20:5000/api",
      "ftp://192.168.1.20:5000",
    ]) {
      assert.throws(() => normalizeLocalApiUrl(apiUrl), Error, apiUrl)
    }
  })

  it("restores a saved address and persists a changed local server before applying it", async () => {
    const storage = makeStorage("http://192.168.1.20:5000/")
    const appliedUrls: (string | null)[] = []
    const config = createApiServerConfig({ storage, isWeb: false, applyApiBaseUrl: (url) => appliedUrls.push(url) })

    await config.initialize()
    assert.deepEqual(appliedUrls, ["http://192.168.1.20:5000"])

    const savedUrl = await config.save("http://10.0.0.4:5000")
    assert.equal(savedUrl, "http://10.0.0.4:5000")
    assert.equal(storage.values.get(API_SERVER_STORAGE_KEY), "http://10.0.0.4:5000")
    assert.deepEqual(appliedUrls, ["http://192.168.1.20:5000", "http://10.0.0.4:5000"])
  })

  it("does not persist or apply invalid addresses", async () => {
    const storage = makeStorage()
    const appliedUrls: (string | null)[] = []
    const config = createApiServerConfig({ storage, isWeb: false, applyApiBaseUrl: (url) => appliedUrls.push(url) })

    await assert.rejects(config.save("http://203.0.113.1:5000"), /Solo se permiten IP privadas/)
    assert.equal(storage.values.size, 0)
    assert.deepEqual(appliedUrls, [])
  })

  it("keeps web configuration in memory without calling secure storage", async () => {
    const storage = {
      isAvailableAsync: async () => { throw new Error("SecureStore is native only") },
      getItemAsync: async () => { throw new Error("SecureStore is native only") },
      setItemAsync: async () => { throw new Error("SecureStore is native only") },
    }
    const appliedUrls: (string | null)[] = []
    const config = createApiServerConfig({ storage, isWeb: true, applyApiBaseUrl: (url) => appliedUrls.push(url) })

    await config.initialize()
    await config.save("http://192.168.1.20:5000")

    assert.deepEqual(appliedUrls, [null, "http://192.168.1.20:5000"])
  })
})