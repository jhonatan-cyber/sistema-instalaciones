import { NextRequest, NextResponse } from "next/server"
import { isPermissionError } from "@/lib/api-permissions"
import { requireProductReadPermission } from "@/lib/server/product-access"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import {
  deleteProductWithPrisma,
  getProductWithPrisma,
  updateProductWithPrisma,
} from "@/modules/products/interface/api/products"
import { isProductDomainError } from "@/modules/products/domain/product"
import { isAdministratorRoleName } from "@/modules/roles/domain/permissions"
import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"
import { listPublicCompatibleProducts } from "@/modules/product-compatibility/product-compatibility"
import { resolveMobileBranchId } from "../../_lib/branch-access"
import { omitProductCost } from "../../_lib/products"
import { requireMobileProductPermission } from "../../_lib/product-permissions"

export const dynamic = "force-dynamic"

const EDITABLE_PRODUCT_FIELDS = new Set([
  "code",
  "name",
  "sn",
  "categoryId",
  "parentId",
  "salePrice",
  "minimumStock",
  "unit",
  "supplierId",
  "brandId",
  "brand",
  "model",
  "nextArrivalDate",
  "description",
  "photo",
  "photos",
])



async function getScopedProduct(
  request: NextRequest,
  access: { userId: string; userRole?: string },
  id: string,
) {
  const requestedBranchId = new URL(request.url).searchParams.get("branchId")
  const branchId = await resolveMobileBranchId(
    access,
    requestedBranchId === "all" ? undefined : requestedBranchId,
  )
  return getProductWithPrisma(id, branchId)
}

function getEditableProductInput(body: unknown): Record<string, unknown> | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null

  return Object.fromEntries(
    Object.entries(body).filter(([key]) => EDITABLE_PRODUCT_FIELDS.has(key)),
  )
}

function productErrorResponse(error: unknown, fallback: string) {
  if (error instanceof BranchAccessError) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode })
  }
  if (isProductDomainError(error)) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
  if (error instanceof Error) {
    const message = error.message.toLowerCase()
    if (message.includes("not found")) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }
    if (
      message.includes("already exists") ||
      message.includes("ya existe") ||
      message.includes("invalid_input") ||
      message.includes("required") ||
      message.includes("must be")
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
  }

  logger.error(fallback, error)
  return NextResponse.json({ error: fallback }, { status: 500 })
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requireProductReadPermission(request)
    if (isPermissionError(access)) return access

    const { id } = await context.params
    const requestedBranchId = new URL(request.url).searchParams.get("branchId")
    const branchId = await resolveMobileBranchId(
      access,
      requestedBranchId === "all" ? undefined : requestedBranchId,
    )
    const product = await getProductWithPrisma(id, branchId)

    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    const productResponse = access.canViewCost ? product : omitProductCost(product)
    let compatibleProducts: Awaited<ReturnType<typeof listPublicCompatibleProducts>> = []
    if (product.catalogProductId) {
      try {
        compatibleProducts = await listPublicCompatibleProducts(product.catalogProductId)
      } catch (error) {
        logger.error("Failed to fetch compatible products for mobile product:", error)
      }
    }

    return NextResponse.json({ ...productResponse, compatibleProducts })
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    logger.error("Failed to fetch mobile product:", error)
    return NextResponse.json({ error: "No se pudo cargar el producto" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requireMobileProductPermission(request, "edit")
    if (isPermissionError(access)) return access

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
    }
    const input = getEditableProductInput(body)
    if (!input || Object.keys(input).length === 0) {
      return NextResponse.json({ error: "No se recibieron datos editables del producto" }, { status: 400 })
    }

    const { id } = await context.params
    const currentProduct = await getScopedProduct(request, access, id)
    if (!currentProduct) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    const product = await updateProductWithPrisma(id, input, access.userId)
    notifyStorefrontSync("products", { action: "updated", productId: id })
    return NextResponse.json(omitProductCost(product))
  } catch (error) {
    return productErrorResponse(error, "No se pudo actualizar el producto")
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requireMobileProductPermission(request, "edit")
    if (isPermissionError(access)) return access

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
    }
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof (body as Record<string, unknown>).active !== "boolean"
    ) {
      return NextResponse.json({ error: "Se requiere un estado activo válido" }, { status: 400 })
    }

    const { id } = await context.params
    const currentProduct = await getScopedProduct(request, access, id)
    if (!currentProduct) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    const product = await updateProductWithPrisma(
      id,
      { active: (body as Record<string, unknown>).active as boolean },
      access.userId,
    )
    notifyStorefrontSync("products", { action: "updated", productId: id })
    return NextResponse.json(omitProductCost(product))
  } catch (error) {
    return productErrorResponse(error, "No se pudo cambiar el estado del producto")
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requireMobileProductPermission(request, "delete")
    if (isPermissionError(access)) return access
    if (!isAdministratorRoleName(access.userRole)) {
      return NextResponse.json(
        { error: "Solo un administrador puede eliminar productos de todas las sucursales y su historial asociado" },
        { status: 403 },
      )
    }

    const { id } = await context.params
    const currentProduct = await getScopedProduct(request, access, id)
    if (!currentProduct) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    const result = await deleteProductWithPrisma(id)
    notifyStorefrontSync("products", { action: "deleted", productId: id })
    return NextResponse.json({
      ...result,
      message: result.deletedCatalog
        ? "Producto eliminado del catálogo y de todas las sucursales."
        : "Producto eliminado correctamente.",
    })
  } catch (error) {
    return productErrorResponse(error, "No se pudo eliminar el producto")
  }
}