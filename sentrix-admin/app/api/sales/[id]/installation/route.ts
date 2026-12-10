import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextRequest, NextResponse } from "next/server"
import { SalesDomainError } from "@/modules/sales/domain/errors"
import { updateSaleInstallationWithPrisma } from "@/modules/sales/interface/api/update-sale-installation"

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(request, "installations", "edit");
  if (isPermissionError(access)) return access;

  try {
    const { prisma } = await import("@/lib/prisma")
    const { id } = await params
    const body = await request.json()
    const updatedSale = await updateSaleInstallationWithPrisma(prisma, {
      saleId: id,
      status: body.status,
    })

    return NextResponse.json(updatedSale)
  } catch (error) {
    if (error instanceof SalesDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    }

    return NextResponse.json(
      { error: "Error al actualizar el estado de instalación" },
      { status: 500 },
    )
  }
}
