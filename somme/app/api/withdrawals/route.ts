import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { listWithdrawalsWithPrisma, createWithdrawalWithPrisma } from "@/modules/withdrawals/interface/api/withdrawals"
import { isWithdrawalDomainError } from "@/modules/withdrawals/domain/withdrawal"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "withdrawals", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "50")

    const result = await listWithdrawalsWithPrisma({ page, limit })

    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to fetch withdrawals",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "withdrawals", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    const withdrawal = await createWithdrawalWithPrisma({
      ...body,
      deliveredByUserId: permissionCheck.userId,
    })

    return NextResponse.json(withdrawal, { status: 201 })
  } catch (error) {
    if (isWithdrawalDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Datos inválidos", details: error },
        { status: 400 },
      )
    }

    if (error instanceof Error && error.message.includes("no encontrado")) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    return NextResponse.json(
      {
        error: "Error al crear el retiro",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
