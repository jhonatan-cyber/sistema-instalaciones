import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import {
  getPayrollWithPrisma,
  updatePayrollWithPrisma,
  deletePayrollWithPrisma,
} from "@/modules/payrolls/interface/api/payrolls"
import { PayrollNotFoundError } from "@/modules/payrolls/domain/payroll"
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  const access = await requirePermission(request, "payrolls", "view");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await Promise.resolve(params)
    const payroll = await getPayrollWithPrisma(id)

    if (!payroll) {
      return NextResponse.json({ error: "Payroll not found" }, { status: 404 })
    }

    return NextResponse.json(payroll)
  } catch (error) {
    logger.error("Error fetching payroll:", error)
    return NextResponse.json({ error: "Failed to fetch payroll" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  const access = await requirePermission(request, "payrolls", "edit");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await Promise.resolve(params)
    const body = await request.json()

    const payroll = await updatePayrollWithPrisma(id, body)
    return NextResponse.json(payroll)
  } catch (error) {
    logger.error("Error updating payroll:", error)
    if (error instanceof PayrollNotFoundError) {
      return NextResponse.json({ error: "Payroll not found" }, { status: 404 })
    }
    return NextResponse.json({ error: "Failed to update payroll" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  const access = await requirePermission(request, "payrolls", "delete");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await Promise.resolve(params)
    await deletePayrollWithPrisma(id)

    return NextResponse.json({ message: "Payroll deleted" })
  } catch (error) {
    logger.error("Error deleting payroll:", error)
    if (error instanceof PayrollNotFoundError) {
      return NextResponse.json({ error: "Payroll not found" }, { status: 404 })
    }
    return NextResponse.json({ error: "Failed to delete payroll" }, { status: 500 })
  }
}
