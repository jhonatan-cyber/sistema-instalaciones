import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { createKardexApi } from "@/modules/inventory/interface/api/kardex"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import type { MovementSource, MovementType } from "@/modules/inventory/domain/kardex"
import { logger } from "@/lib/server/logger"

const { getKardexMovements, getLowStockAlerts } = createKardexApi(prisma)

export async function GET(request: NextRequest) {
  try {
    const permission = await requirePermission(request, "inventory", "view")
    if (isPermissionError(permission)) return permission

    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type") // "movements" or "alerts"

    if (type === "alerts") {
      const branchId = searchParams.get("branchId")
      const alerts = await getLowStockAlerts(branchId)
      return NextResponse.json({ alerts })
    }

    // Default: kardex movements
    const productId = searchParams.get("productId")
    const search = searchParams.get("search")?.trim() || null
    const branchId = searchParams.get("branchId")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const movementType = searchParams.get("movementType") as MovementType | null
    const source = searchParams.get("source") as MovementSource | null
    const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10)
    const parsedLimit = Number.parseInt(searchParams.get("limit") || "50", 10)
    const page = Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1
    const limit = Number.isFinite(parsedLimit) ? Math.min(200, Math.max(1, parsedLimit)) : 50
    const validTypes: MovementType[] = ["entrada", "salida", "transferencia", "ajuste"]
    const validSources: MovementSource[] = ["compra", "venta", "transferencia", "ajuste", "devolucion", "retiro", "otro"]

    if (movementType && !validTypes.includes(movementType)) {
      return NextResponse.json({ error: "Tipo de movimiento inválido" }, { status: 400 })
    }
    if (source && !validSources.includes(source)) {
      return NextResponse.json({ error: "Origen de movimiento inválido" }, { status: 400 })
    }
    if (startDate && Number.isNaN(Date.parse(startDate))) {
      return NextResponse.json({ error: "Fecha inicial inválida" }, { status: 400 })
    }
    if (endDate && Number.isNaN(Date.parse(endDate))) {
      return NextResponse.json({ error: "Fecha final inválida" }, { status: 400 })
    }

    const result = await getKardexMovements({
      search,
      productId,
      branchId,
      startDate,
      endDate,
      type: movementType,
      source,
      page,
      limit,
    })

    return NextResponse.json(result)
  } catch (error) {
    logger.error("Error fetching kardex:", error)
    return NextResponse.json(
      { error: "Error al obtener el kardex" },
      { status: 500 },
    )
  }
}
