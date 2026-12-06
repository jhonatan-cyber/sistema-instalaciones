import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError, requireResourceBranchAccess } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { SalesDomainError } from "@/modules/sales/domain/errors"
import { getSaleWithPrisma } from "@/modules/sales/interface/api/get-sale"
import { fullUpdateSaleWithPrisma } from "@/modules/sales/interface/api/full-update-sale"
import { updateSaleWithPrisma } from "@/modules/sales/interface/api/update-sale"
import { omitProductCost } from "../../_lib/products"

export const dynamic = "force-dynamic"

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requirePermission(request, "sales", "view")
    if (isPermissionError(access)) return access

    const { id } = await context.params
    await requireResourceBranchAccess(access, "sale", id)
    const { prisma } = await import("@/lib/prisma")
    const sale = await getSaleWithPrisma(prisma, id)

    return NextResponse.json(omitProductCost(sale))
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof SalesDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to fetch mobile sale:", error)
    return NextResponse.json({ error: "No se pudo cargar el detalle de la venta" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requirePermission(request, "sales", "edit")
    if (isPermissionError(access)) return access

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Datos de venta inválidos" }, { status: 400 })
    }

    const { id } = await context.params
    await requireResourceBranchAccess(access, "sale", id)
    const { prisma } = await import("@/lib/prisma")
    const sale = await updateSaleWithPrisma(prisma, {
      ...(body as Record<string, unknown>),
      id,
      cancelledByUserId: access.userId,
    })

    return NextResponse.json(omitProductCost(sale))
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof SalesDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to update mobile sale:", error)
    return NextResponse.json({ error: "No se pudo actualizar la venta" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requirePermission(request, "sales", "edit")
    if (isPermissionError(access)) return access

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Datos de venta inválidos" }, { status: 400 })
    }

    const { id } = await context.params
    await requireResourceBranchAccess(access, "sale", id)
    const input = body as Record<string, unknown>
    const { prisma } = await import("@/lib/prisma")
    const existing = await prisma.sale.findUnique({ where: { id }, select: { branchId: true } })
    if (!existing) return NextResponse.json({ error: "Venta no encontrada" }, { status: 404 })
    if (input.branchId !== existing.branchId) {
      return NextResponse.json({ error: "No se puede cambiar la sucursal de una venta" }, { status: 400 })
    }

    const sale = await fullUpdateSaleWithPrisma(prisma, {
      ...input,
      id,
    } as Parameters<typeof fullUpdateSaleWithPrisma>[1])
    return NextResponse.json(omitProductCost(sale))
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof SalesDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to edit mobile sale:", error)
    return NextResponse.json({ error: "No se pudo editar la venta" }, { status: 500 })
  }
}