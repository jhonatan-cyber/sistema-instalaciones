import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  getProductWithPrisma,
  updateProductWithPrisma,
  deleteProductWithPrisma,
} from "@/modules/products/interface/api/products";
import { isProductDomainError } from "@/modules/products/domain/product"
import { requireProductReadPermission } from "@/lib/server/product-access";
import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"
export const dynamic = "force-dynamic"

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requireProductReadPermission(request);
    if (isPermissionError(access)) return access;
    const params = await context.params
    const product = await getProductWithPrisma(params.id)

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    if (access.restrictToAssignedBranch) {
      const { prisma } = await import("@/lib/prisma");
      const user = await prisma.user.findUnique({
        where: { id: access.userId },
        select: { branchId: true },
      });
      const productBranch = await prisma.product.findUnique({
        where: { id: params.id },
        select: { branchId: true },
      });
      if (!user?.branchId || user.branchId !== productBranch?.branchId)
        return NextResponse.json(
          { error: "No tienes acceso al producto de esta sucursal" },
          { status: 403 },
        );
    }
    if (!access.canViewCost) {
      const { purchasePrice: _cost, ...publicProduct } = product;
      return NextResponse.json(publicProduct);
    }

    return NextResponse.json(product)
  } catch (error) {
    logger.error("Error fetching product:", error)
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "products", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { userId } = permissionCheck
    const params = await context.params
    const body = await request.json()

    // Validation delegated to use case
    const product = await updateProductWithPrisma(params.id, body, userId)

    notifyStorefrontSync("products", {
      action: "updated",
      productId: params.id,
    });

    return NextResponse.json(product)
  } catch (error) {
    if (isProductDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: "Product not found" }, { status: 404 })
      }
      if (error.message.includes("already exists")) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      if (
        error.message.includes("INVALID_INPUT") ||
        error.message.includes("required") ||
        error.message.includes("must be")
      ) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    }

    logger.error("Error updating product:", error)
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "products", "delete")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const params = await context.params
    const result = await deleteProductWithPrisma(params.id)

    notifyStorefrontSync("products", {
      action: "deleted",
      productId: params.id,
    });

    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof Error && error.message.includes("not found")) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    logger.error("Error deleting product:", error)
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 })
  }
}
