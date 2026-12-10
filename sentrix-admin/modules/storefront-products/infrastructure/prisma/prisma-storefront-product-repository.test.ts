import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const productCatalogFindManyMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {
    productCatalog: {
      findMany: productCatalogFindManyMock,
    },
  },
}))

describe("PrismaListStorefrontProductsRepository", () => {
  beforeEach(() => {
    productCatalogFindManyMock.mockReset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it("filters subcategories by categoryId in catalog products", async () => {
    productCatalogFindManyMock.mockResolvedValueOnce([{ id: "prod-1" }])

    const { PrismaListStorefrontProductsRepository } = await import("./prisma-storefront-product-repository")
    const repository = new PrismaListStorefrontProductsRepository()

    const result = await repository.list({
      subcategoryId: "sub-cat",
    })

    expect(productCatalogFindManyMock).toHaveBeenCalledTimes(1)
    expect(productCatalogFindManyMock.mock.calls[0][0].where.AND).toEqual(
      expect.arrayContaining([
        { categoryId: "sub-cat" },
      ]),
    )
    expect(productCatalogFindManyMock.mock.calls[0][0].where).not.toHaveProperty("categoryId")
    expect(result).toEqual({
      products: [{ id: "prod-1" }],
      total: 1,
    })
  })

  it("includes search filters in storefront catalog queries", async () => {
    productCatalogFindManyMock.mockResolvedValueOnce([])

    const { PrismaListStorefrontProductsRepository } = await import("./prisma-storefront-product-repository")
    const repository = new PrismaListStorefrontProductsRepository()

    await repository.list({
      search: "xiaomi",
      categoryId: "tv-box",
    })

    expect(productCatalogFindManyMock).toHaveBeenCalledTimes(1)
    expect(productCatalogFindManyMock.mock.calls[0][0].where.AND).toEqual(
      expect.arrayContaining([
        {
          OR: [
            { categoryId: "tv-box" },
            { category: { is: { parentId: "tv-box", active: true } } },
          ],
        },
      ]),
    )
    expect(productCatalogFindManyMock.mock.calls[0][0].where).not.toHaveProperty("categoryId")
    expect(productCatalogFindManyMock.mock.calls[0][0].where.AND).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          OR: expect.arrayContaining([
            expect.objectContaining({
              name: expect.objectContaining({
                contains: "xiaomi",
              }),
            }),
          ]),
        }),
      ]),
    )
  })
})
