import { describe, expect, it } from "vitest"
import { buildAdminProductWhere, serializeAdminProduct } from "./ProductMapper"

describe("buildAdminProductWhere product search", () => {
  it("requires each search term to match at least one product field", () => {
    const where = buildAdminProductWhere({ search: "Cámara Hikvision" })
    const clauses = where.AND as { OR: Record<string, unknown>[] }[]

    expect(clauses).toHaveLength(2)
    expect(clauses[0].OR).toContainEqual({ name: { contains: "Cámara", mode: "insensitive" } })
    expect(clauses[0].OR).toContainEqual({ category: { is: { name: { contains: "Cámara", mode: "insensitive" } } } })
    expect(clauses[1].OR).toContainEqual({ brandText: { contains: "Hikvision", mode: "insensitive" } })
    expect(clauses[1].OR).toContainEqual({ supplier: { is: { name: { contains: "Hikvision", mode: "insensitive" } } } })
  })

  it("searches visible numeric prices and inventory quantities without exposing purchase cost", () => {
    const where = buildAdminProductWhere({ search: "180", customerPriceMultiplier: 1.2 })
    const matches = where.OR as Record<string, unknown>[]

    expect(matches).toContainEqual({ salePrice: 180 })
    expect(matches).toContainEqual({ stock: 180 })
    expect(matches).toContainEqual({ minimumStock: 180 })
    expect(matches).toContainEqual({ salePrice: 150 })
    expect(matches).not.toContainEqual({ purchasePrice: 180 })
  })
})

describe("serializeAdminProduct inventory location", () => {
  it("includes the location type so clients can distinguish branches from warehouses", () => {
    const product = serializeAdminProduct({
      id: "product-1",
      name: "Cámara",
      stock: 5,
      branchId: "warehouse-1",
      branch: { id: "warehouse-1", name: "Almacén Central", type: "warehouse" },
    })

    expect(product).toMatchObject({
      branchId: "warehouse-1",
      branchName: "Almacén Central",
      branchType: "warehouse",
    })
  })
})