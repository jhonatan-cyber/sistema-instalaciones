import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { SalesDomainError } from "@/modules/sales/domain/errors"
import { registerSaleRefundWithPrisma } from "@/modules/sales/interface/api/register-sale-refund"
import { listSaleRefundsWithPrisma } from "@/modules/sales/interface/api/list-sale-refunds"
export async function POST(request: NextRequest) {
  try {
    const { prisma } = await import("@/lib/prisma")
    const permissionCheck = await requirePermission(request, "sales", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    const result = await registerSaleRefundWithPrisma(prisma, body)

    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof SalesDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    }

    logger.error("Error al registrar devoluciÃ³n:", error)
    return NextResponse.json(
      { error: "Error al registrar la devoluciÃ³n" },
      { status: 500 },
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { prisma } = await import("@/lib/prisma")
    const permissionCheck = await requirePermission(request, "sales", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const saleId = searchParams.get("saleId")
    const cashRecordId = searchParams.get("cashRecordId")
    const refunds = await listSaleRefundsWithPrisma(prisma, {
      saleId,
      cashRecordId,
    })

    return NextResponse.json(refunds)
  } catch (error) {
    if (error instanceof SalesDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    }

    logger.error("Error al obtener devoluciones:", error)
    return NextResponse.json(
      { error: "Error al obtener devoluciones" },
      { status: 500 },
    )
  }
}
