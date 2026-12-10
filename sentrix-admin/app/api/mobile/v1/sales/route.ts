import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { SalesDomainError } from "@/modules/sales/domain/errors"
import { createSaleWithPrisma } from "@/modules/sales/interface/api/create-sale"
import { listSalesWithPrisma } from "@/modules/sales/interface/api/list-sales"
import { resolveMobileBranchId } from "../_lib/branch-access"
import { omitProductCost } from "../_lib/products"
import { prepareMobileSale } from "../_lib/sales"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const access = await requirePermission(request, "sales", "view")
    if (isPermissionError(access)) return access

    const { searchParams } = new URL(request.url)
    const requestedBranchId = searchParams.get("branchId")
    const branchId = await resolveMobileBranchId(
      access,
      requestedBranchId === "all" ? undefined : requestedBranchId,
    )
    const { prisma } = await import("@/lib/prisma")
    const sales = await listSalesWithPrisma(prisma, {
      search: searchParams.get("search"),
      status: searchParams.get("status"),
      paymentMethod: searchParams.get("paymentMethod"),
      dateFilter: searchParams.get("dateFilter"),
      startDate: searchParams.get("startDate"),
      endDate: searchParams.get("endDate"),
      branchId,
      page: Math.max(1, Number(searchParams.get("page")) || 1),
      limit: Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 30)),
    })

    return NextResponse.json(omitProductCost(sales))
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to fetch mobile sales:", error)
    return NextResponse.json({ error: "No se pudieron cargar las ventas" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await requirePermission(request, "sales", "create")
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

    const input = body as Record<string, unknown>
    const requestedBranchId = typeof input.branchId === "string" ? input.branchId : undefined
    const branchId = await resolveMobileBranchId(access, requestedBranchId)
    if (!branchId) {
      return NextResponse.json({ error: "La sucursal es requerida" }, { status: 400 })
    }

    const { prisma } = await import("@/lib/prisma")
    const saleInput = await prepareMobileSale(prisma, access.userId, branchId, input)
    const sale = await createSaleWithPrisma(prisma, saleInput)

    return NextResponse.json(omitProductCost(sale), { status: 201 })
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    if (error instanceof SalesDomainError || error instanceof CashDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode ?? 400 })
    }

    logger.error("Failed to create mobile sale:", error)
    return NextResponse.json({ error: "No se pudo registrar la venta" }, { status: 500 })
  }
}