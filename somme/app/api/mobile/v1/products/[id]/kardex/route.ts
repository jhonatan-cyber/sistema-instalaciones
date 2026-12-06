import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { prisma } from "@/lib/prisma"
import { createKardexApi } from "@/modules/inventory/interface/api/kardex"
import {
  getProductRegistrationHistoryWithPrisma,
  getProductWithPrisma,
} from "@/modules/products/interface/api/products"
import type { KardexMovement } from "@/modules/inventory/domain/kardex"
import { resolveMobileBranchId } from "../../../_lib/branch-access"

const { getKardexMovements, getKardexMovementStats } = createKardexApi(prisma)

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requirePermission(request, "inventory", "view")
    if (isPermissionError(access)) return access

    const { id } = await context.params
    const { searchParams } = new URL(request.url)
    const requestedBranchId = searchParams.get("branchId")
    const branchId = await resolveMobileBranchId(
      access,
      requestedBranchId === "all" ? undefined : requestedBranchId,
    )
    const product = await getProductWithPrisma(id)
    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    const productIdentity = product as typeof product & {
      branchProducts?: Array<{ id: string }>
      catalogProductId?: string | null
    }
    const productFilters = {
      productId: id,
      productIds: [...new Set([id, ...(productIdentity.branchProducts ?? []).map((branchProduct) => branchProduct.id)])],
      productCatalogId: productIdentity.catalogProductId ?? undefined,
      branchId,
    }
    const page = parsePage(searchParams.get("page"), 1)
    const limit = Math.min(parsePage(searchParams.get("limit"), 50), 100)
    const registrationHistory = await getProductRegistrationHistoryWithPrisma(
      id,
      productIdentity.catalogProductId,
    )
    const registrationDate = registrationHistory?.occurredAt ?? product.createdAt
    const registrationMovement: KardexMovement | null = registrationDate
      ? {
          id: registrationHistory?.id ?? `product-registration-${id}`,
          date: registrationDate,
          productId: id,
          productCatalogId: productIdentity.catalogProductId ?? null,
          productName: product.name,
          productCode: product.code ?? null,
          branchId: null,
          branchName: null,
          type: "transferencia",
          source: "transferencia",
          quantity: 0,
          title: registrationHistory?.title ?? "Producto registrado en el sistema",
          stockBefore: null,
          stockAfter: null,
          unitPrice: null,
          referenceId: registrationHistory?.referenceId ?? id,
          referenceCode: null,
          userId: product.createdByUserId ?? "system",
          userName: registrationHistory?.actorName ?? product.createdByName ?? "Sistema",
          notes: registrationHistory?.detail ?? "Registro inicial del producto",
        }
      : null
    const [result, stats] = await Promise.all([
      getKardexMovements(
        { ...productFilters, page, limit },
        registrationMovement ? [registrationMovement] : [],
      ),
      getKardexMovementStats(productFilters),
    ])
    return NextResponse.json({
      ...result,
      product: { id: product.id, name: product.name, code: product.code },
      stats,
    })
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    logger.error("Failed to fetch mobile product kardex:", error)
    return NextResponse.json({ error: "No se pudo cargar el kardex del producto" }, { status: 500 })
  }
}

function parsePage(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}