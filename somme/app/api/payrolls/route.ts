import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import {
  listPayrollsWithPrisma,
  createPayrollWithPrisma,
} from "@/modules/payrolls/interface/api/payrolls"
import { PayrollNotFoundError } from "@/modules/payrolls/domain/payroll"
/**
 * GET /api/payrolls
 * Listar planillas con filtros opcionales
 */
export async function GET(request: NextRequest) {
  const access = await requirePermission(request, "payrolls", "view");
  if (isPermissionError(access)) return access;

  try {
    const { searchParams } = new URL(request.url)
    const filters = {
      search: searchParams.get("search") || undefined,
      status: searchParams.get("status") || undefined,
      userId: searchParams.get("userId") || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
    }

    const payrolls = await listPayrollsWithPrisma(filters)
    return NextResponse.json(payrolls)
  } catch (error) {
    logger.error("Error fetching payrolls:", error)
    return NextResponse.json(
      { error: "Failed to fetch payrolls" },
      { status: 500 }
    )
  }
}

/**
 * POST /api/payrolls
 * Crear una planilla manualmente
 */
export async function POST(request: NextRequest) {
  const access = await requirePermission(request, "payrolls", "create");
  if (isPermissionError(access)) return access;

  try {
    const body = await request.json()
    const payroll = await createPayrollWithPrisma(body)
    return NextResponse.json(payroll, { status: 201 })
  } catch (error) {
    logger.error("Error creating payroll:", error)
    if (error instanceof Error) {
      if (error.message === "User not found") {
        return NextResponse.json({ error: "User not found" }, { status: 404 })
      }
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json(
      { error: "Failed to create payroll" },
      { status: 500 }
    )
  }
}
