import type { Product } from "@/lib/types"

/**
 * Product search can return either a grouped catalog row or a flat branch row.
 * Normalize both shapes so the sales form always works with the assigned branch.
 */
export function getProductForBranch(
  product: Product,
  branchId?: string | null,
): Product | undefined {
  if (!branchId || branchId === "none") return undefined

  return (
    product.branchProducts?.find((branchProduct) => branchProduct.branchId === branchId) ??
    (product.branchId === branchId ? product : undefined)
  )
}
