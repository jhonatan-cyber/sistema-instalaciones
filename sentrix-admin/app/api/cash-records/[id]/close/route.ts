import { auth } from "@/lib/auth"
import { logger } from "@/lib/server/logger"
import { CashDomainError } from "@/modules/cash/domain/errors"
import {
  closeCashRecordWithPrisma,
  previewCashRecordClosureWithPrisma,
} from "@/modules/cash/interface/api/close-cash-record"
import { NextRequest, NextResponse } from "next/server"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth(request)
    if (!session?.user?.id) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

    const { id } = await params
    const requestedCount = Number(request.nextUrl.searchParams.get("finalCashCount") || 0)
    const { prisma } = await import("@/lib/prisma")
    const reconciliation = await previewCashRecordClosureWithPrisma(
      prisma,
      id,
      Number.isFinite(requestedCount) ? requestedCount : 0,
    )
    return NextResponse.json(reconciliation)
  } catch (error) {
    if (error instanceof CashDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Error al calcular el cierre de caja:", error)
    return NextResponse.json({ error: "Error al calcular el cierre de caja" }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { prisma } = await import("@/lib/prisma")
    const session = await auth(request)
    if (!session?.user?.id) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

    const { id: cashRecordId } = await params
    const body = await request.json()
    const result = await closeCashRecordWithPrisma(prisma, {
      cashRecordId,
      finalCashCount: body.finalCashCount,
      notes: body.notes,
      discrepancies: body.discrepancies ?? [],
      closedByUserId: session.user.id,
      closedByLabel: session.user.email || session.user.id,
    })
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof CashDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Error al cerrar la caja:", error)
    return NextResponse.json(
      {
        error: "Error al cerrar la caja",
        details: error instanceof Error ? error.message : "Unknown error",
        stack: process.env.NODE_ENV === "development"
          ? error instanceof Error ? error.stack : "No stack"
          : undefined,
      },
      { status: 500 },
    )
  }
}
