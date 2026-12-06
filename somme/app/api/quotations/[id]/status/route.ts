import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { updateQuotationStatusWithPrisma } from "@/modules/quotations/interface/api/quotation-detail"
import { isQuotationDomainError } from "@/modules/quotations/domain/quotation"

type RouteContext = {
  params: Promise<{ id: string }>
}

async function resolveParams(context: RouteContext) {
  const params = await context.params
  return params.id
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const permissionCheck = await requirePermission(request, "quotations", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const id = await resolveParams(context)
    const body = await request.json()

    if (typeof body.status !== "string") {
      return NextResponse.json(
        { error: "El campo 'status' es requerido" },
        { status: 400 },
      )
    }

    const quotation = await updateQuotationStatusWithPrisma(id, body.status)

    return NextResponse.json(quotation)
  } catch (error) {
    if (isQuotationDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(
      { error: "Error al actualizar estado de cotización" },
      { status: 500 },
    )
  }
}
