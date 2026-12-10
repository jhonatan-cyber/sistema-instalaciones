import { NextRequest, NextResponse } from "next/server"
import type { Prisma } from "@prisma/client"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { BranchAccessError, getBranchScope } from "@/lib/server/branch-access"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "sales", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const status = searchParams.get("status")
    const paymentMethod = searchParams.get("paymentMethod")
    const dateFilter = searchParams.get("dateFilter")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    let branchId = searchParams.get("branchId")
    const date = searchParams.get("date")
    const installerId = searchParams.get("installerId")

    const { prisma } = await import("@/lib/prisma")
    const scope = await getBranchScope(permissionCheck)
    if (!scope.isAdmin) branchId = scope.branchId
    // Construir where con los mismos filtros usados por el listado de ventas.
    const where: Prisma.SaleWhereInput = {}
    if (branchId && branchId !== "all") where.branchId = branchId
    if (status && status !== "all") where.status = status
    if (installerId) where.installerId = installerId
    if (paymentMethod && paymentMethod !== "all") {
      // Incluir ventas mixtas que contienen el método seleccionado.
      const method = paymentMethod.toLowerCase().trim()
      if (method === "mixto") {
        where.paymentMethod = "mixto"
      } else {
        where.OR = [
          { paymentMethod: method },
          {
            paymentMethod: "mixto",
            payments: { array_contains: [{ method }] },
          },
        ]
      }
    }
    if (search?.trim()) {
      const searchOr: Prisma.SaleWhereInput[] = [
        { clientName: { contains: search.trim(), mode: "insensitive" } },
        { id: { contains: search.trim() } },
        { clientPhone: { contains: search.trim(), mode: "insensitive" } },
      ]
      if (where.OR) {
        const paymentOr = where.OR
        delete where.OR
        where.AND = [{ OR: paymentOr }, { OR: searchOr }]
      } else {
        where.OR = searchOr
      }
    }
    // Aplicar dateFilter/date/startDate/endDate igual que en prisma-sales-query-repository
    const { boliviaDateRange, startOfDayBolivia, endOfDayBolivia, todayBoliviaRange, weekBoliviaRange, monthBoliviaRange, previousMonthBoliviaRange, yearBoliviaRange } = await import("@/lib/server/date-utils")
    let dateRange: { gte?: Date; lte?: Date } | undefined
    if (date) {
      dateRange = boliviaDateRange(date, date)
    } else if (dateFilter && dateFilter !== "all") {
      switch (dateFilter) {
        case "today": dateRange = todayBoliviaRange(); break
        case "week": dateRange = weekBoliviaRange(); break
        case "month": dateRange = monthBoliviaRange(); break
        case "previous-month": dateRange = previousMonthBoliviaRange(); break
        case "year": dateRange = yearBoliviaRange(); break
        case "custom": {
          const range: { gte?: Date; lte?: Date } = {}
          if (startDate) range.gte = startOfDayBolivia(startDate)
          if (endDate) range.lte = endOfDayBolivia(endDate)
          dateRange = Object.keys(range).length ? range : undefined
          break
        }
      }
    }
    if (dateRange) where.date = dateRange

    // Métricas desde PostgreSQL (Fase 10)
    const [totalSales, completedSales, pendingSales, cancelledSales, aggregates] = await Promise.all([
      prisma.sale.count({ where }),
      prisma.sale.count({ where: { ...where, status: "completada" } }),
      prisma.sale.count({ where: { ...where, status: "pendiente" } }),
      prisma.sale.count({ where: { ...where, status: "cancelada" } }),
      prisma.sale.aggregate({
        where,
        _sum: { total: true },
      }),
    ])

    const completedAgg = await prisma.sale.aggregate({
      where: { ...where, status: "completada" },
      _sum: { total: true },
    })
    const cancelledAgg = await prisma.sale.aggregate({
      where: { ...where, status: "cancelada" },
      _sum: { total: true },
    })

    return NextResponse.json({
      totalSales,
      completedSales,
      pendingSales,
      cancelledSales,
      totalSold: Number(aggregates._sum.total ?? 0),
      totalCompleted: Number(completedAgg._sum.total ?? 0),
      totalCancelled: Number(cancelledAgg._sum.total ?? 0),
    })
  } catch (error) {
    if (error instanceof BranchAccessError) return NextResponse.json({ error: error.message }, { status: error.statusCode })
    return NextResponse.json({ error: "Failed to fetch sales stats" }, { status: 500 })
  }
}
