import { describe, expect, it, vi } from "vitest"

const listStorefrontCategoriesMock = vi.fn()

vi.mock("@/modules/storefront-products/interface/api/storefront-products", () => ({
  listStorefrontCategories: listStorefrontCategoriesMock,
}))

describe("/api/store/categories", () => {
  it("delegates storefront categories to the storefront-products module", async () => {
    listStorefrontCategoriesMock.mockResolvedValueOnce({ data: [], count: 0 })

    const { GET } = await import("./route")
    const response = await GET()

    expect(response.status).toBe(200)
    expect(listStorefrontCategoriesMock).toHaveBeenCalledTimes(1)
  })
})
