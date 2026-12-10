import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const { requirePermission, isPermissionError } = await import("@/lib/api-permissions")

  try {
    const permissionCheck = await requirePermission(request, "sales", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const branchId = searchParams.get("branchId")
    const productIds = searchParams.get("productIds")?.split(",").filter(Boolean) || []

    if (!branchId) {
      return NextResponse.json(
        { error: "Se requiere branchId" },
        { status: 400 },
      )
    }

    if (productIds.length === 0) {
      return NextResponse.json([])
    }

    const inventories = await prisma.productBranchInventory.findMany({
      where: {
        branchId,
        productCatalogId: { in: productIds },
        status: "active",
      },
      select: {
        productCatalogId: true,
        stock: true,
      },
    })

    const result = inventories.map((inv) => ({
      productId: inv.productCatalogId,
      stock: inv.stock,
    }))

    return NextResponse.json(result)
  } catch (error) {
    logger.error("Error fetching stock:", error)
    return NextResponse.json(
      { error: "No se pudo obtener el stock" },
      { status: 500 },
    )
  }
}