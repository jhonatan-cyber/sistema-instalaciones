import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { ExpenseDomainError } from "@/modules/expenses/domain/errors"
import { createExpenseWithPrisma } from "@/modules/expenses/interface/api/create-expense"
import { listExpensesWithPrisma } from "@/modules/expenses/interface/api/list-expenses"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "expenses", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const { prisma } = await import("@/lib/prisma")

    const expenses = await listExpensesWithPrisma(prisma, {
      search: searchParams.get("search"),
      category: searchParams.get("category"),
      date: searchParams.get("date"),
      dateFrom: searchParams.get("dateFrom"),
      dateTo: searchParams.get("dateTo"),
      dateFilter: searchParams.get("dateFilter"),
      branchId: searchParams.get("branchId"),
    })

    return NextResponse.json(expenses)
  } catch (error) {
    if (error instanceof ExpenseDomainError) {
      return NextResponse.json(
        { error: error.message, details: error.details },
        { status: error.statusCode },
      )
    }

    return NextResponse.json({ error: "Failed to fetch expenses" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const access = await requirePermission(request, "expenses", "create");
  if (isPermissionError(access)) return access;

  try {
    const body = await request.json()
    const { prisma } = await import("@/lib/prisma")
    const expense = await createExpenseWithPrisma(prisma, body)

    return NextResponse.json(expense, { status: 201 })
  } catch (error) {
    if (error instanceof ExpenseDomainError) {
      return NextResponse.json(
        { error: error.message, details: error.details },
        { status: error.statusCode },
      )
    }

    return NextResponse.json({ error: "Failed to create expense" }, { status: 500 })
  }
}
