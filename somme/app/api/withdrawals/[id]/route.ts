import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { updateWithdrawalWithPrisma } from "@/modules/withdrawals/interface/api/withdrawals"
import { isWithdrawalDomainError } from "@/modules/withdrawals/domain/withdrawal"

export const dynamic = "force-dynamic"

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params

    const permissionCheck = await requirePermission(request, "withdrawals", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    const withdrawal = await updateWithdrawalWithPrisma(id, body)

    return NextResponse.json(withdrawal, { status: 200 })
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
        error: "Error al actualizar el retiro",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
