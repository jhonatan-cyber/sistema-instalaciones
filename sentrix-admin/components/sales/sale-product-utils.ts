import type { Product } from "@/lib/types"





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
