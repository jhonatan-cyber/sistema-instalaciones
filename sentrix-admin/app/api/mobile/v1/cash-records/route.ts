import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { createCashRecordWithPrisma } from "@/modules/cash/interface/api/create-cash-record"
import { listCashRecordsWithPrisma } from "@/modules/cash/interface/api/list-cash-records"
import { getOpenCashRecordWithPrisma } from "@/modules/cash/interface/api/get-open-cash-record"
import { resolveMobileBranchId } from "../_lib/branch-access"
import { omitProductCost } from "../_lib/products"

export const dynamic = "force-dynamic"

function isValidDateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export async function GET(request: NextRequest) {
  try {
    const access = await requirePermission(request, "cash", "view")
    if (isPermissionError(access)) return access

    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    if (
      (startDate && !isValidDateOnly(startDate)) ||
      (endDate && !isValidDateOnly(endDate)) ||
      (startDate && endDate && startDate > endDate)
    ) {
      return NextResponse.json({ error: "Rango de fechas inválido" }, { status: 400 })
    }

    const branchId = await resolveMobileBranchId(access, searchParams.get("branchId"))
    const { prisma } = await import("@/lib/prisma")
    const cashRecords = await listCashRecordsWithPrisma(prisma, {
      search: searchParams.get("search"),
      branchId,
      startDate,
      endDate,
      status: searchParams.get("status"),
      month: searchParams.get("month"),
    })

    return NextResponse.json(omitProductCost(cashRecords))
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to fetch mobile cash records:", error)
    return NextResponse.json({ error: "No se pudo consultar la caja" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await requirePermission(request, "cash", "create")
    if (isPermissionError(access)) return access

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
    }
    const input = body as { branchId?: unknown; openingBalance?: unknown; notes?: unknown } | null
    const openingBalance = Number(input?.openingBalance)
    if (
      !input ||
      input.openingBalance === undefined ||
      input.openingBalance === null ||
      input.openingBalance === "" ||
      !Number.isFinite(openingBalance) ||
      openingBalance < 0 ||
      (input.branchId !== undefined && typeof input.branchId !== "string") ||
      (input.notes !== undefined && typeof input.notes !== "string")
    ) {
      return NextResponse.json({ error: "Monto inicial de caja inválido" }, { status: 400 })
    }

    const branchId = await resolveMobileBranchId(
      access,
      typeof input.branchId === "string" ? input.branchId : undefined,
    )
    if (!branchId) return NextResponse.json({ error: "La sucursal es requerida" }, { status: 400 })

    const { prisma } = await import("@/lib/prisma")
    const openCash = (await getOpenCashRecordWithPrisma(prisma, {
      branchId,
    })) as { isOpen: boolean }
    if (openCash.isOpen) {
      return NextResponse.json(
        { error: "Ya existe una caja abierta para esta sucursal" },
        { status: 409 },
      )
    }

    const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/La_Paz" }).format(
      new Date(),
    )
    const cashRecord = await createCashRecordWithPrisma(prisma, {
      date,
      openingBalance,
      cashIncome: 0,
      cashExpenses: 0,
      closingBalance: openingBalance,
      userId: access.userId,
      branchId,
      status: "open",
      notes: typeof input.notes === "string" ? input.notes : null,
    })

    return NextResponse.json(omitProductCost(cashRecord), { status: 201 })
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof CashDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to open mobile cash register:", error)
    return NextResponse.json({ error: "No se pudo abrir la caja" }, { status: 500 })
  }
}