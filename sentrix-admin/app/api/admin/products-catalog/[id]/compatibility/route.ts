import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"
import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"
import {
  CompatibleProductUnavailableError,
  getProductCompatibility,
  ProductCatalogItemNotFoundError,
  ProductCompatibilityInputError,
  replaceProductCompatibility,
} from "@/modules/product-compatibility/product-compatibility"

export const dynamic = "force-dynamic"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "inventory", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params
    const compatibility = await getProductCompatibility(id)
    if (!compatibility) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    return NextResponse.json(compatibility)
  } catch (error) {
    logger.error("Error fetching product compatibility:", error)
    return NextResponse.json({ error: "No se pudo cargar la compatibilidad." }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "inventory", "edit")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
    }
    const compatibleProductIds =
      body && typeof body === "object" && !Array.isArray(body)
        ? (body as { compatibleProductIds?: unknown }).compatibleProductIds
        : undefined
    const compatibility = await replaceProductCompatibility(id, compatibleProductIds)
    if (!compatibility) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    notifyStorefrontSync("products", { action: "compatibility-updated", productId: id })

    return NextResponse.json(compatibility)
  } catch (error) {
    if (error instanceof ProductCatalogItemNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    if (
      error instanceof ProductCompatibilityInputError ||
      error instanceof CompatibleProductUnavailableError
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    logger.error("Error updating product compatibility:", error)
    return NextResponse.json({ error: "No se pudo actualizar la compatibilidad." }, { status: 500 })
  }
}