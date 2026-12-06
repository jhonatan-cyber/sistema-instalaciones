import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "inventory", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") ?? ""
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "200"), 500)

    const { listProductCatalog } = await import(
      "@/modules/product-catalog/interface/api/product-catalog"
    )

    const result = await listProductCatalog({ search, limit })

    return NextResponse.json(result)
  } catch (error) {
    logger.error("Error fetching product catalog:", error)
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 })
  }
}