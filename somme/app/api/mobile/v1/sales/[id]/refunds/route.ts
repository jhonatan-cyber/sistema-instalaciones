import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError, requireResourceBranchAccess } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { SalesDomainError } from "@/modules/sales/domain/errors"
import { listSaleRefundsWithPrisma } from "@/modules/sales/interface/api/list-sale-refunds"
import { registerSaleRefundWithPrisma } from "@/modules/sales/interface/api/register-sale-refund"

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requirePermission(request, "sales", "view")
    if (isPermissionError(access)) return access

    const { id: saleId } = await context.params
    await requireResourceBranchAccess(access, "sale", saleId)

    const { prisma } = await import("@/lib/prisma")
    const cashRecords = await listSaleRefundsWithPrisma(prisma, { saleId, cashRecordId: null }) as { metadata?: unknown }[]
    const refunds: Record<string, unknown>[] = []
    for (const cashRecord of cashRecords) {
      const metadata = cashRecord.metadata as { refunds?: unknown } | null
      if (!Array.isArray(metadata?.refunds)) continue
      for (const refund of metadata.refunds) {
        if (
          refund && typeof refund === "object" && !Array.isArray(refund)
          && (refund as Record<string, unknown>).saleId === saleId
        ) {
          refunds.push(refund as Record<string, unknown>)
        }
      }
    }

    return NextResponse.json(refunds)
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof SalesDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to fetch mobile sale refunds:", error)
    return NextResponse.json({ error: "No se pudo cargar el historial de devoluciones" }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requirePermission(request, "sales", "edit")
    if (isPermissionError(access)) return access

    const { id: saleId } = await context.params
    await requireResourceBranchAccess(access, "sale", saleId)

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Datos de devolución inválidos" }, { status: 400 })
    }

    const { prisma } = await import("@/lib/prisma")
    const result = await registerSaleRefundWithPrisma(prisma, {
      ...(body as Record<string, unknown>),
      saleId,
    })
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof SalesDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to register mobile sale refund:", error)
    return NextResponse.json({ error: "No se pudo registrar la devolución" }, { status: 500 })
  }
}