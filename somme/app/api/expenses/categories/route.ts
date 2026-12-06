import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { ExpenseDomainError } from "@/modules/expenses/domain/errors"
import { listExpenseCategoriesWithPrisma } from "@/modules/expenses/interface/api/list-expense-categories"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const { prisma } = await import("@/lib/prisma")
    const permissionCheck = await requirePermission(request, "expenses", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const categories = await listExpenseCategoriesWithPrisma(prisma)

    return NextResponse.json(categories)
  } catch (error) {
    if (error instanceof ExpenseDomainError) {
      return NextResponse.json(
        { error: error.message, details: error.details },
        { status: error.statusCode },
      )
    }

    return NextResponse.json(
      { error: "Failed to fetch expense categories" },
      { status: 500 },
    )
  }
}
