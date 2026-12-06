import {
  BranchAccessError,
  requireResourceBranchAccess,
} from "@/lib/server/branch-access";
import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextResponse } from "next/server"
import { PurchaseDomainError } from "@/modules/purchases/domain/errors"
import { getPurchaseWithPrisma } from "@/modules/purchases/interface/api/get-purchase"
import { updatePurchaseWithPrisma } from "@/modules/purchases/interface/api/update-purchase"
import { deletePurchaseWithPrisma } from "@/modules/purchases/interface/api/delete-purchase"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(request, "purchases", "view");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params
    await requireResourceBranchAccess(access, "purchase", id);
    const { prisma } = await import("@/lib/prisma")
    const purchase = await getPurchaseWithPrisma(prisma, id)

    return NextResponse.json(purchase)
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    if (error instanceof PurchaseDomainError) {
      return NextResponse.json(
        { error: error.message, details: error.details },
        { status: error.statusCode },
      )
    }

    return NextResponse.json({ error: "Error al obtener compra" }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(request, "purchases", "edit");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params
    await requireResourceBranchAccess(access, "purchase", id);
    const body = await request.json()
    const { prisma } = await import("@/lib/prisma")
    const purchase = await updatePurchaseWithPrisma(prisma, id, body)

    return NextResponse.json(purchase)
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    if (error instanceof PurchaseDomainError) {
      return NextResponse.json(
        { error: error.message, details: error.details },
        { status: error.statusCode },
      )
    }

    return NextResponse.json({ error: "Error al actualizar compra" }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(request, "purchases", "delete");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params
    await requireResourceBranchAccess(access, "purchase", id);
    const { prisma } = await import("@/lib/prisma")
    const result = await deletePurchaseWithPrisma(prisma, id)

    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    if (error instanceof PurchaseDomainError) {
      return NextResponse.json(
        { error: error.message, details: error.details },
        { status: error.statusCode },
      )
    }

    return NextResponse.json({ error: "Error al eliminar compra" }, { status: 500 })
  }
}
