import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { triggerInventoryUpdate } from "@/modules/products-catalog/infrastructure/realtime/PusherInventoryPublisher"
import { StockTransferDomainError } from "@/modules/stock-transfers/domain/errors"
import { validateTransferItems } from "@/modules/stock-transfers/domain/stock-transfer"
import { createCompletedStockTransferWithPrisma, listStockTransfersWithPrisma } from "@/modules/stock-transfers/interface/api/stock-transfers"
export async function GET(request: NextRequest) {
  const { prisma } = await import("@/lib/prisma")
  try {
    const permissionCheck = await requirePermission(request, "inventory", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const fromBranchId = searchParams.get("fromBranchId")
    const toBranchId = searchParams.get("toBranchId")

    const transfers = await listStockTransfersWithPrisma(prisma, {
      fromBranchId,
      toBranchId,
    })

    return NextResponse.json(transfers)
  } catch (error) {
    logger.error("List transfers error:", error)
    return NextResponse.json({ error: "Failed to fetch transfers" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const { prisma } = await import("@/lib/prisma")
  try {
    const permissionCheck = await requirePermission(request, "inventory", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    const { fromBranchId, toBranchId, items, notes } = body

    if (!fromBranchId || !toBranchId || !items || !items.length) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 })
    }

    if (fromBranchId === toBranchId) {
      return NextResponse.json({ error: "Las sucursales de origen y destino deben ser diferentes" }, { status: 400 })
    }

    if (!validateTransferItems(items)) {
      return NextResponse.json({ error: "Todos los items deben incluir un producto de catalogo y una cantidad valida" }, { status: 400 })
    }

    const userId = permissionCheck.userId

    const result = await prisma.$transaction(async (tx) => {
      return createCompletedStockTransferWithPrisma(tx, {
        fromBranchId,
        toBranchId,
        userId,
        notes,
        items,
      })
    })

    // Disparar evento de actualización de inventario
    await triggerInventoryUpdate({
      type: "update",
      message: `Transferencia de stock completada desde ${result.fromBranchId} hacia ${result.toBranchId}`
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    if (error instanceof StockTransferDomainError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    logger.error("Transfer error:", error)
    return NextResponse.json({ error: (error as Error).message || "Failed to create transfer" }, { status: 500 })
  }
}
