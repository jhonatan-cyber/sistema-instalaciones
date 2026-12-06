import { requireProductReadPermission } from "@/lib/server/product-access";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  listProductsWithPrisma,
  createProductWithPrisma,
} from "@/modules/products/interface/api/products";
import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"
import { isProductDomainError } from "@/modules/products/domain/product";
export const dynamic = "force-dynamic"

async function requireInventoryOrProductsPermission(
  request: NextRequest,
  action: "view" | "create",
) {
  const inventoryPermission = await requirePermission(request, "inventory", action)
  if (!isPermissionError(inventoryPermission)) {
    return inventoryPermission
  }

  return requirePermission(request, "products", action)
}

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requireProductReadPermission(request)
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "50")

    const search = searchParams.get("search") || undefined
    const categoryId = searchParams.get("categoryId") || undefined
    const subcategoryId = searchParams.get("subcategoryId") || undefined
    const supplierId = searchParams.get("supplierId") || undefined
    const brandId = searchParams.get("brandId") || undefined
    let branchId = searchParams.get("branchId") || undefined
    const lowStock = searchParams.get("lowStock") === "true"
    const grouped = searchParams.get("grouped") !== "false"

    if (permissionCheck.restrictToAssignedBranch) {
      const { prisma } = await import("@/lib/prisma")
      const assignedUser = await prisma.user.findUnique({
        where: { id: permissionCheck.userId },
        select: { branchId: true },
      })

      if (!assignedUser?.branchId || assignedUser.branchId === "none") {
        return NextResponse.json(
          { error: "No tienes una sucursal asignada" },
          { status: 403 },
        )
      }

      branchId = assignedUser.branchId
    }

    const result = await listProductsWithPrisma({
      search: search || undefined,
      categoryId,
      subcategoryId,
      supplierId,
      brandId,
      branchId,
      lowStock,
      page,
      limit,
      grouped,
    })

    if (!permissionCheck.canViewCost) {
      const withoutCost = (
        product: Record<string, unknown>,
      ): Record<string, unknown> => {
        const { purchasePrice: _cost, branchProducts, ...rest } = product;
        return {
          ...rest,
          ...(Array.isArray(branchProducts)
            ? { branchProducts: branchProducts.map(withoutCost) }
            : {}),
        };
      };
      return NextResponse.json({
        ...result,
        data: result.data.map((product) =>
          withoutCost(product as unknown as Record<string, unknown>),
        ),
      });
    }
    return NextResponse.json(result)
  } catch (error) {
    logger.error("Error listing products:", error)
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requireInventoryOrProductsPermission(request, "create")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()

    // Validation delegated to use case
    const product = await createProductWithPrisma({
      ...body,
      createdByUserId: permissionCheck.userId,
    })

    notifyStorefrontSync("products", {
      action: "created",
      productId: product.id,
    });

    return NextResponse.json(product, { status: 201 })
  } catch (error) {
    if (isProductDomainError(error))
      return NextResponse.json({ error: error.message }, { status: 400 })
    if (error instanceof Error) {
      const message = error.message.toLowerCase()
      if (message.includes("already exists") || message.includes("ya existe")) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      if (
        error.message.includes("INVALID_INPUT") ||
        message.includes("required") ||
        message.includes("must be")
      ) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
    }

    logger.error("Error creating product:", error)
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 })
  }
}
