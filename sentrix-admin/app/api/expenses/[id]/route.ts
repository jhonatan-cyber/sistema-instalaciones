import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { ExpenseDomainError } from "@/modules/expenses/domain/errors"
import { deleteExpenseWithPrisma } from "@/modules/expenses/interface/api/delete-expense"
import { getExpenseWithPrisma } from "@/modules/expenses/interface/api/get-expense"
import { updateExpenseWithPrisma } from "@/modules/expenses/interface/api/update-expense"
import { NextRequest, NextResponse } from "next/server"

type RouteContext = {
  params: Promise<{
    id: string
  }>
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const access = await requirePermission(_request, "expenses", "view");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await context.params
    const { prisma } = await import("@/lib/prisma")
    const expense = await getExpenseWithPrisma(prisma, id)

    return NextResponse.json(expense)
  } catch (error) {
    if (error instanceof ExpenseDomainError) {
      return NextResponse.json(
        { error: error.message, details: error.details },
        { status: error.statusCode },
      )
    }

    return NextResponse.json({ error: "Failed to fetch expense" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const access = await requirePermission(request, "expenses", "edit");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await context.params
    const body = await request.json()
    const { prisma } = await import("@/lib/prisma")
    const expense = await updateExpenseWithPrisma(prisma, id, body)

    return NextResponse.json(expense)
  } catch (error) {
    if (error instanceof ExpenseDomainError) {
      return NextResponse.json(
        { error: error.message, details: error.details },
        { status: error.statusCode },
      )
    }

    return NextResponse.json({ error: "Failed to update expense" }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const access = await requirePermission(_request, "expenses", "delete");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await context.params
    const { prisma } = await import("@/lib/prisma")
    const result = await deleteExpenseWithPrisma(prisma, id)

    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof ExpenseDomainError) {
      return NextResponse.json(
        { error: error.message, details: error.details },
        { status: error.statusCode },
      )
    }

    return NextResponse.json({ error: "Failed to delete expense" }, { status: 500 })
  }
}
