import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { prisma } from "@/lib/prisma"
import { InventoryDomainError } from "@/modules/inventory/domain/errors"
import { applyInventoryStockAdjustment } from "@/modules/inventory/infrastructure/prisma/stock-adjustments"
import { resolveMobileBranchId } from "../../_lib/branch-access"

export async function POST(request: NextRequest) {
  try {
    const access = await requirePermission(request, "inventory", "edit")
    if (isPermissionError(access)) return access

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
    }

    const input = body as { productId?: unknown; delta?: unknown; branchId?: unknown } | null
    if (
      !input ||
      typeof input.productId !== "string" ||
      !input.productId.trim() ||
      !Number.isSafeInteger(input.delta) ||
      input.delta === 0 ||
      (input.branchId !== undefined && typeof input.branchId !== "string")
    ) {
      return NextResponse.json(
        { error: "Se requiere productId y un delta entero distinto de cero" },
        { status: 400 },
      )
    }

    const branchId = await resolveMobileBranchId(
      access,
      typeof input.branchId === "string" ? input.branchId : undefined,
    )
    if (!branchId) {
      return NextResponse.json({ error: "Se requiere branchId" }, { status: 400 })
    }

    const product = await prisma.$transaction((tx) =>
      applyInventoryStockAdjustment(tx, {
        productId: input.productId as string,
        delta: input.delta as number,
        branchId,
        requireActive: true,
      }),
    )

    return NextResponse.json({
      success: true,
      productId: product.id,
      branchId,
      stock: product.stock,
    })
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    if (error instanceof InventoryDomainError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    logger.error("Failed to adjust mobile inventory:", error)
    return NextResponse.json({ error: "No se pudo ajustar el inventario" }, { status: 500 })
  }
}