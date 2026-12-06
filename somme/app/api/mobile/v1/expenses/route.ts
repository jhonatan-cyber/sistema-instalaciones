import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { ExpenseDomainError } from "@/modules/expenses/domain/errors"
import { createExpenseWithPrisma } from "@/modules/expenses/interface/api/create-expense"
import { listExpensesWithPrisma } from "@/modules/expenses/interface/api/list-expenses"
import { resolveMobileBranchId } from "../_lib/branch-access"
import { omitProductCost } from "../_lib/products"

export const dynamic = "force-dynamic"

function serializeExpenseAmount(expense: unknown): unknown {
  if (!expense || typeof expense !== "object" || Array.isArray(expense)) return expense

  const expenseRecord = expense as Record<string, unknown>
  return { ...expenseRecord, amount: String(expenseRecord.amount) }
}

export async function GET(request: NextRequest) {
  try {
    const access = await requirePermission(request, "expenses", "view")
    if (isPermissionError(access)) return access

    const { searchParams } = new URL(request.url)
    const requestedBranchId = searchParams.get("branchId")
    const branchId = await resolveMobileBranchId(access, requestedBranchId)
    const { prisma } = await import("@/lib/prisma")
    const expenses = await listExpensesWithPrisma(prisma, {
      search: searchParams.get("search"),
      category: searchParams.get("category"),
      date: searchParams.get("date"),
      dateFrom: searchParams.get("dateFrom"),
      dateTo: searchParams.get("dateTo"),
      dateFilter: searchParams.get("dateFilter"),
      branchId,
    })

    return NextResponse.json(omitProductCost(expenses.map(serializeExpenseAmount)))
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof ExpenseDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode ?? 403 })
    }
    logger.error("Failed to fetch mobile expenses:", error)
    return NextResponse.json({ error: "No se pudieron cargar los gastos" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await requirePermission(request, "expenses", "create")
    if (isPermissionError(access)) return access

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Datos de gasto inválidos" }, { status: 400 })
    }

    const input = body as Record<string, unknown>
    const requestedBranchId = typeof input.branchId === "string" ? input.branchId : undefined
    const branchId = await resolveMobileBranchId(access, requestedBranchId)
    if (!branchId) return NextResponse.json({ error: "La sucursal es requerida" }, { status: 400 })

    const { prisma } = await import("@/lib/prisma")
    const expense = await createExpenseWithPrisma(prisma, {
      date: input.date as string,
      description: input.description as string,
      amount: input.amount as number,
      category: input.category as string,
      notes: typeof input.notes === "string" ? input.notes : null,
      branchId,
      responsibleUserId: access.userId,
    })

    return NextResponse.json(omitProductCost(serializeExpenseAmount(expense)), { status: 201 })
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof ExpenseDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode ?? 403 })
    }
    logger.error("Failed to create mobile expense:", error)
    return NextResponse.json({ error: "No se pudo registrar el gasto" }, { status: 500 })
  }
}