import { NextRequest, NextResponse } from "next/server"
import { requireProductReadPermission } from "@/lib/server/product-access"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { createProductWithPrisma, listProductsWithPrisma } from "@/modules/products/interface/api/products"
import { isPermissionError } from "@/lib/api-permissions"
import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"
import { isProductDomainError } from "@/modules/products/domain/product"
import { resolveMobileBranchId } from "../_lib/branch-access"
import { omitProductCost } from "../_lib/products"
import { getMobileProductPermissions, requireMobileProductPermission } from "../_lib/product-permissions"

export const dynamic = "force-dynamic"

function parsePage(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

export async function GET(request: NextRequest) {
  try {
    const access = await requireProductReadPermission(request)
    if (isPermissionError(access)) return access

    const { searchParams } = new URL(request.url)
    const requestedBranchId = searchParams.get("branchId")
    const branchId = await resolveMobileBranchId(
      access,
      requestedBranchId === "all" ? undefined : requestedBranchId,
    )
    const page = parsePage(searchParams.get("page"), 1)
    const limit = Math.min(parsePage(searchParams.get("limit"), 30), 100)
    const result = await listProductsWithPrisma({
      search: searchParams.get("search")?.trim() || undefined,
      categoryId: searchParams.get("categoryId") || undefined,
      subcategoryId: searchParams.get("subcategoryId") || undefined,
      supplierId: searchParams.get("supplierId") || undefined,
      brandId: searchParams.get("brandId") || undefined,
      branchId,
      lowStock: searchParams.get("lowStock") === "true",
      page,
      limit,
      grouped: true,
    })
    const resultWithPermissions = {
      ...result,
      permissions: await getMobileProductPermissions(access.userId, access.userRole),
    }

    if (access.canViewCost) return NextResponse.json(resultWithPermissions)

    return NextResponse.json({
      ...resultWithPermissions,
      data: omitProductCost(result.data),
    })
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    logger.error("Failed to fetch mobile products:", error)
    return NextResponse.json({ error: "No se pudieron cargar los productos" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await requireMobileProductPermission(request, "create")
    if (isPermissionError(access)) return access

    const body = await request.json()
    const product = await createProductWithPrisma({
      ...body,
      createdByUserId: access.userId,
    })

    notifyStorefrontSync("products", {
      action: "created",
      productId: product.id,
    })

    const canViewCost = ["admin", "administrador"].includes(access.userRole?.toLowerCase() ?? "")
    return NextResponse.json(canViewCost ? product : omitProductCost(product), { status: 201 })
  } catch (error) {
    if (isProductDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof Error) {
      const message = error.message.toLowerCase()
      if (
        message.includes("already exists") ||
        message.includes("ya existe") ||
        error.message.includes("INVALID_INPUT") ||
        message.includes("required") ||
        message.includes("must be")
      ) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
    }

    logger.error("Failed to create mobile product:", error)
    return NextResponse.json({ error: "No se pudo crear el producto" }, { status: 500 })
  }
}