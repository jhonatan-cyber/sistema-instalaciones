import { BranchAccessError, getBranchScope } from "@/lib/server/branch-access";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { PurchaseDomainError } from "@/modules/purchases/domain/errors"
import { listPurchasesWithPrisma } from "@/modules/purchases/interface/api/list-purchases"
import { createPurchaseWithPrisma } from "@/modules/purchases/interface/api/create-purchase"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "purchases", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const status = searchParams.get("status")
    const date = searchParams.get("date")
    const dateFrom = searchParams.get("dateFrom")
    const dateTo = searchParams.get("dateTo")
    const dateFilter = searchParams.get("dateFilter")
    let branchId = searchParams.get("branchId");
    const scope = await getBranchScope(permissionCheck);
    if (!scope.isAdmin) branchId = scope.branchId;

    const { prisma } = await import("@/lib/prisma")
    const purchases = await listPurchasesWithPrisma(prisma, {
      search,
      status,
      date,
      dateFrom,
      dateTo,
      dateFilter,
      branchId,
    })

    return NextResponse.json(purchases)
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    return NextResponse.json({ error: "Error al obtener compras" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const permissionCheck = await requirePermission(request as NextRequest, "purchases", "create")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    if (
      typeof body.branchId !== "string" ||
      !body.branchId ||
      body.branchId === "none"
    )
      return NextResponse.json(
        { error: "La sucursal es requerida" },
        { status: 400 },
      );
    const scope = await getBranchScope(permissionCheck);
    if (!scope.isAdmin && scope.branchId !== body.branchId)
      return NextResponse.json(
        { error: "No tienes acceso a la sucursal seleccionada" },
        { status: 403 },
      );
    const { prisma } = await import("@/lib/prisma")
    const purchase = await createPurchaseWithPrisma(prisma, {
      ...body,
      buyerUserId: permissionCheck.userId,
    })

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

    return NextResponse.json({ error: "Error al crear compra" }, { status: 500 })
  }
}
