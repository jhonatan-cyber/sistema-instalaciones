import { describe, expect, it } from "vitest"
import type { Product } from "@/lib/types"
import { getProductForBranch } from "./sale-product-utils"

const product = (values: Partial<Product>): Product => values as Product

describe("getProductForBranch", () => {
  it("returns the matching row from a grouped product", () => {
    const branchRow = product({ id: "branch-product", branchId: "branch-1", stock: 4 })
    const grouped = product({
      id: "catalog-product",
      branchProducts: [branchRow],
    })

    expect(getProductForBranch(grouped, "branch-1")).toBe(branchRow)
  })

  it("returns a flat product belonging to the branch", () => {
    const flat = product({ id: "branch-product", branchId: "branch-1", stock: 4 })

    expect(getProductForBranch(flat, "branch-1")).toBe(flat)
  })

  it("rejects a product belonging to another branch", () => {
    const flat = product({ id: "branch-product", branchId: "branch-2", stock: 4 })

    expect(getProductForBranch(flat, "branch-1")).toBeUndefined()
  })
})
