import type { NextRequest } from "next/server"
import { afterEach, describe, expect, it, vi } from "vitest"

const listStorefrontBrandsMock = vi.fn()

vi.mock("@/modules/storefront-products/interface/api/storefront-products", () => ({
  listStorefrontBrands: listStorefrontBrandsMock,
}))

describe("/api/store/brands", () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_SITE_URL
  })

  it("delegates storefront brands to the storefront-products module", async () => {
    listStorefrontBrandsMock.mockResolvedValueOnce({ data: [], count: 0 })

    const { GET } = await import("./route")
    const request = {
      nextUrl: new URL("https://somme.test/api/store/brands"),
    } as NextRequest
    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(listStorefrontBrandsMock).toHaveBeenCalledWith("https://somme.test")
  })

  it("prefers NEXT_PUBLIC_SITE_URL when present", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://cdn.somme.test/"
    listStorefrontBrandsMock.mockResolvedValueOnce({ data: [], count: 0 })

    const { GET } = await import("./route")
    const request = {
      nextUrl: new URL("https://ignored.test/api/store/brands"),
    } as NextRequest
    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(listStorefrontBrandsMock).toHaveBeenCalledWith("https://cdn.somme.test")
  })
})
