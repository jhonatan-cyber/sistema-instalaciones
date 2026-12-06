import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import {
  getPayrollPaymentWithPrisma,
  markPayrollAsPaidWithPrisma,
} from "@/modules/payrolls/interface/api/payrolls"
import {
  PayrollNotFoundError,
  PayrollValidationError,
} from "@/modules/payrolls/domain/payroll"
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(request, "payrolls", "edit");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params
    const body = await request.json()
    const payroll = await markPayrollAsPaidWithPrisma(id, body)
    return NextResponse.json(payroll)
  } catch (error) {
    if (error instanceof PayrollNotFoundError) {
      return NextResponse.json({ error: "Planilla no encontrada" }, { status: 404 })
    }
    if (error instanceof PayrollValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof Error && error.message === "PAYROLL_ALREADY_PAID") {
      return NextResponse.json(
        { error: "Esta planilla ya fue pagada" },
        { status: 400 },
      )
    }

    logger.error("Error processing payment:", error)
    return NextResponse.json({ error: "Error al procesar el pago" }, { status: 500 })
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(request, "payrolls", "view");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params
    const paymentInfo = await getPayrollPaymentWithPrisma(id)
    return NextResponse.json(paymentInfo)
  } catch (error) {
    if (error instanceof PayrollNotFoundError) {
      return NextResponse.json({ error: "Planilla no encontrada" }, { status: 404 })
    }
    if (error instanceof PayrollValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    logger.error("Error fetching payment info:", error)
    return NextResponse.json(
      { error: "Error al obtener informacion de pago" },
      { status: 500 },
    )
  }
}
