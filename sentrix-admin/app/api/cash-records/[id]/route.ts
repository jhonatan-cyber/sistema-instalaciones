import { logger } from "@/lib/server/logger";
import { CashDomainError } from "@/modules/cash/domain/errors"
import { updateCashRecordWithPrisma } from "@/modules/cash/interface/api/update-cash-record"
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "cash", "edit")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { prisma } = await import("@/lib/prisma")
    const { id } = await params
    const body = await request.json()
    const updatedRecord = await updateCashRecordWithPrisma(prisma, {
      id,
      ...body,
    })

    return NextResponse.json(updatedRecord)
  } catch (error) {
    if (error instanceof CashDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    }

    logger.error("Error updating cash record:", error)
    return NextResponse.json(
      { error: "Failed to update cash record" },
      { status: 500 },
    )
  }
}
