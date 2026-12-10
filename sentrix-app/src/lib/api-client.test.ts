import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"
import { apiRequest, applyApiServerOverride, getApiBaseUrl, MobileApiError } from "./api-client.ts"

const originalApiUrl = process.env.EXPO_PUBLIC_API_URL
const originalFetch = globalThis.fetch

afterEach(() => {
  applyApiServerOverride(null)
  if (originalApiUrl === undefined) {
    delete process.env.EXPO_PUBLIC_API_URL
  } else {
    process.env.EXPO_PUBLIC_API_URL = originalApiUrl
  }
  globalThis.fetch = originalFetch
})

describe("mobile API client", () => {
  it("normalizes the configured API base URL", () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"

    assert.equal(getApiBaseUrl(), "https://erp.somme.test")
  })

  it("uses the selected local server instead of the bundled URL", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    applyApiServerOverride("http://192.168.1.20:5000/")
    let requestUrl = ""
    globalThis.fetch = async (input) => {
      requestUrl = String(input)
      return { ok: true, status: 200, json: async () => ({}) } as Response
    }

    await apiRequest("/api/mobile/v1/auth/session")

    assert.equal(requestUrl, "http://192.168.1.20:5000/api/mobile/v1/auth/session")
  })

  it("sends JSON requests with the Bearer token and returns parsed data", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    let requestUrl = ""
    let requestInit: RequestInit | undefined
    globalThis.fetch = async (input, init) => {
      requestUrl = String(input)
      requestInit = init
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      } as Response
    }

    const result = await apiRequest<{ success: boolean }>("/api/mobile/v1/auth/session", {
      headers: { Authorization: "Bearer token-1" },
    })

    assert.deepEqual(result, { success: true })
    assert.equal(requestUrl, "https://erp.somme.test/api/mobile/v1/auth/session")
    assert.deepEqual(requestInit?.headers, {
      Accept: "application/json",
      Authorization: "Bearer token-1",
    })
  })

  it("surfaces server errors and rejects missing API configuration", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    globalThis.fetch = async () =>
      ({
        ok: false,
        status: 401,
        json: async () => ({ error: "Sesion invalida o expirada" }),
      }) as Response

    await assert.rejects(apiRequest("/api/mobile/v1/auth/session"), {
      name: "MobileApiError",
      status: 401,
      message: "Sesion invalida o expirada",
    })

    delete process.env.EXPO_PUBLIC_API_URL
    await assert.rejects(apiRequest("/api/mobile/v1/auth/session"), MobileApiError)
  })
})