import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { getProductStatsWithMetrics } from "@/modules/products/interface/api/products"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "inventory", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { searchParams } = new URL(request.url)
    const summary = await getProductStatsWithMetrics({
      search: searchParams.get("search"),
      categoryId: searchParams.get("categoryId"),
      subcategoryId: searchParams.get("subcategoryId"),
      supplierId: searchParams.get("supplierId"),
      brandId: searchParams.get("brandId"),
      branchId: searchParams.get("branchId"),
    })
    return NextResponse.json(summary)
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch product stats" },
      { status: 500 },
    )
  }
}
