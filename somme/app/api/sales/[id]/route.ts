import {
  BranchAccessError,
  requireResourceBranchAccess,
} from "@/lib/server/branch-access";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { SalesDomainError } from "@/modules/sales/domain/errors"
import { getSaleWithPrisma } from "@/modules/sales/interface/api/get-sale"
import { updateSaleWithPrisma } from "@/modules/sales/interface/api/update-sale"
import { deleteSaleWithPrisma } from "@/modules/sales/interface/api/delete-sale"
import { fullUpdateSaleWithPrisma } from "@/modules/sales/interface/api/full-update-sale"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "sales", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { prisma } = await import("@/lib/prisma")
    const { id } = await params
    await requireResourceBranchAccess(permissionCheck, "sale", id);
    const sale = await getSaleWithPrisma(prisma, id)

    return NextResponse.json(sale)
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    if (error instanceof SalesDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    }

    return NextResponse.json(
      { error: "Error al obtener la venta" },
      { status: 500 },
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "sales", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { prisma } = await import("@/lib/prisma")
    const { id } = await params
    await requireResourceBranchAccess(permissionCheck, "sale", id);
    const body = await request.json()
    // Ignorar sellerUserId manipulado desde el formulario (Fase 3)
    const { sellerUserId: _ignoredSeller, ...sanitizedBody } = body as Record<string, unknown>
    const sale = await fullUpdateSaleWithPrisma(prisma, {
      ...sanitizedBody,
      id,
    } as Parameters<typeof fullUpdateSaleWithPrisma>[1])

    return NextResponse.json(sale)
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    if (error instanceof SalesDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    }

    return NextResponse.json(
      { error: "Error al actualizar la venta" },
      { status: 500 },
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "sales", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { prisma } = await import("@/lib/prisma")
    const { id } = await params
    await requireResourceBranchAccess(permissionCheck, "sale", id);
    const body = await request.json()
    // Fase 8: auditoría — registrar quién anuló y motivo
    const auditBody = {
      ...body,
      cancelledByUserId: permissionCheck.userId,
      cancelReason: body.cancelReason ?? body.motivo ?? null,
    }
    const sale = await updateSaleWithPrisma(prisma, {
      ...auditBody,
      id,
    })

    return NextResponse.json(sale)
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    if (error instanceof SalesDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    }

    return NextResponse.json(
      {
        error: "Error al actualizar la venta",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "sales", "delete")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { prisma } = await import("@/lib/prisma")
    const { id } = await params
    await requireResourceBranchAccess(permissionCheck, "sale", id);
    const result = await deleteSaleWithPrisma(prisma, id)

    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    if (error instanceof SalesDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      )
    }

    return NextResponse.json(
      { error: "Error al eliminar la venta" },
      { status: 500 },
    )
  }
}
