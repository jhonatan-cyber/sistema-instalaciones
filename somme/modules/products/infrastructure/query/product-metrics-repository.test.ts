import { beforeEach, describe, expect, it, vi } from "vitest"

const findManyMock = vi.fn()
const buildWhereMock = vi.fn()
const serializeGroupedMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      findMany: findManyMock,
    },
  },
}))

vi.mock("@/modules/products-catalog/infrastructure/mappers/ProductMapper", () => ({
  buildAdminProductWhere: buildWhereMock,
  serializeGroupedAdminProducts: serializeGroupedMock,
}))

describe("ProductMetricsRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    buildWhereMock.mockResolvedValue({ branchId: "branch-1" })
    findManyMock.mockResolvedValue([{ id: "raw-product" }])
    serializeGroupedMock.mockReturnValue([
      {
        id: "catalog-1",
        active: true,
        totalStock: 7,
        purchasePrice: 10,
        salePrice: 15,
        lowStockBranchCount: 1,
      },
      {
        id: "catalog-2",
        active: false,
        totalStock: 3,
        purchasePrice: 20,
        salePrice: 30,
        lowStockBranchCount: 0,
      },
    ])
  })

  it("calcula las estadísticas sobre los mismos productos agrupados y filtrados del listado", async () => {
    const { ProductMetricsRepository } = await import("./product-metrics-repository")
    const repository = new ProductMetricsRepository()

    await expect(repository.getStats({
      search: "cámara",
      categoryId: "category-1",
      subcategoryId: "subcategory-1",
      supplierId: "supplier-1",
      brandId: "brand-1",
      branchId: "branch-1",
    })).resolves.toEqual({
      total: 2,
      active: 1,
      lowStock: 1,
      inventoryValue: 130,
      potentialProfit: 65,
    })

    expect(buildWhereMock).toHaveBeenCalledWith({
      search: "cámara",
      categoryId: "category-1",
      subcategoryId: "subcategory-1",
      supplierId: "supplier-1",
      brandId: "brand-1",
      branchId: "branch-1",
    })
    expect(findManyMock).toHaveBeenCalledWith(expect.objectContaining({
      where: { branchId: "branch-1" },
    }))
    expect(serializeGroupedMock).toHaveBeenCalledWith([{ id: "raw-product" }])
  })
})
