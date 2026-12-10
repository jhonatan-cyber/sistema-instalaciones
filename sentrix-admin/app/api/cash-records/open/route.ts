import { NextRequest, NextResponse } from "next/server"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { getOpenCashRecordWithPrisma } from "@/modules/cash/interface/api/get-open-cash-record"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const checkOnly = searchParams.get("checkOnly") === "true"
    let permissionCheck = await requirePermission(request, "cash", "view")
    let restrictToAssignedBranch = false

    if (isPermissionError(permissionCheck) && checkOnly) {
      permissionCheck = await requirePermission(request, "sales", "view")
      restrictToAssignedBranch = !isPermissionError(permissionCheck)
    }

    if (isPermissionError(permissionCheck)) return permissionCheck

    const { prisma } = await import("@/lib/prisma")
    let branchId = searchParams.get("branchId")
    const userId = searchParams.get("userId")

    if (restrictToAssignedBranch) {
      const assignedUser = await prisma.user.findUnique({
        where: { id: permissionCheck.userId },
        select: { branchId: true },
      })

      if (!assignedUser?.branchId || assignedUser.branchId === "none") {
        return NextResponse.json({ isOpen: false, message: "No tienes una sucursal asignada" })
      }

      branchId = assignedUser.branchId
    }

    const response = await getOpenCashRecordWithPrisma(prisma, {
      branchId,
      userId,
    })
    const cashStatus = response as { isOpen?: boolean; message?: string }

    return NextResponse.json(
      checkOnly
        ? { isOpen: cashStatus.isOpen === true, message: cashStatus.message }
        : response,
    )
  } catch (error) {
    if (error instanceof CashDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    }

    return NextResponse.json({
      error: "Error al verificar caja abierta",
    }, { status: 500 })
  }
}
