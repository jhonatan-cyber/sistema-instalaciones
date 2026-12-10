import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextRequest, NextResponse } from "next/server"
import {
  buildCommissionListParams,
  createCommissionFromUnknownWithPrisma,
  listCommissionsWithPrisma,
} from "@/modules/commissions/interface/api/commissions"
import {
  CommissionSaleNotFoundError,
  CommissionUserNotFoundError,
  CommissionValidationError,
} from "@/modules/commissions/domain/commission"

export async function GET(request: NextRequest) {
  const access = await requirePermission(request, "commissions", "view");
  if (isPermissionError(access)) return access;

  try {
    const { searchParams } = new URL(request.url)
    const params = buildCommissionListParams(searchParams)
    const commissions = await listCommissionsWithPrisma(params)

    return NextResponse.json(commissions)
  } catch {
    return NextResponse.json(
      { error: "Error al obtener comisiones" },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  const access = await requirePermission(request, "commissions", "create");
  if (isPermissionError(access)) return access;

  try {
    const body = await request.json()
    const result = await createCommissionFromUnknownWithPrisma(body)

    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof CommissionValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 },
      )
    }

    if (
      error instanceof CommissionSaleNotFoundError ||
      error instanceof CommissionUserNotFoundError
    ) {
      return NextResponse.json(
        { error: error.message },
        { status: 404 },
      )
    }

    return NextResponse.json(
      {
        error: "Error al crear comisi\u00f3n",
        details: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 },
    )
  }
}
