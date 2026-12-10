import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"export const dynamic = "force-dynamic"

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "inventory", "edit")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params
    const body = await request.json()

    const { onSale, discountPercent, originalPrice, salePrice, saleEndDate } = body

    const { updateProductPromotion } = await import(
      "@/modules/product-catalog/interface/api/product-catalog"
    )

    const product = await updateProductPromotion({
      id,
      onSale: Boolean(onSale),
      discountPercent: onSale && discountPercent ? Number(discountPercent) : null,
      originalPrice: onSale && originalPrice ? Number(originalPrice) : null,
      salePrice: salePrice ? Number(salePrice) : undefined,
      saleEndDate: saleEndDate ? String(saleEndDate) : null,
    })

    notifyStorefrontSync("products", { action: "promotion-updated", productId: id })

    return NextResponse.json(product)
  } catch (error) {
    logger.error("Error updating promotion:", error)
    return NextResponse.json({ error: "Failed to update promotion" }, { status: 500 })
  }
}
