import { BranchAccessError, getBranchScope } from "@/lib/server/branch-access";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { SalesDomainError } from "@/modules/sales/domain/errors"
import { createSaleWithPrisma } from "@/modules/sales/interface/api/create-sale"
import { listSalesWithPrisma } from "@/modules/sales/interface/api/list-sales"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "sales", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const status = searchParams.get("status")
    const paymentMethod = searchParams.get("paymentMethod")
    const dateFilter = searchParams.get("dateFilter")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const installerId = searchParams.get("installerId")
    let branchId = searchParams.get("branchId")
    const date = searchParams.get("date")
    // Fase 9: paginación real validada desde PostgreSQL
    const pageParam = searchParams.get("page")
    const limitParam = searchParams.get("limit")
    const page = pageParam
      ? Math.max(1, parseInt(pageParam, 10) || 1)
      : undefined;
    const limit = limitParam
      ? Math.min(100, Math.max(1, parseInt(limitParam, 10) || 20))
      : undefined;

    const { prisma } = await import("@/lib/prisma")
    const scope = await getBranchScope(permissionCheck);
    if (!scope.isAdmin) branchId = scope.branchId;
    const filters: Record<string, unknown> = {
      search,
      status,
      paymentMethod,
      dateFilter,
      startDate,
      endDate,
      installerId,
      branchId,
      date,
    }
    if (page !== undefined) filters.page = page
    if (limit !== undefined) filters.limit = limit
    const sales = await listSalesWithPrisma(prisma, filters as Parameters<typeof listSalesWithPrisma>[1])
    // Mantener compatibilidad: si se pidió paginación, devolver estructura { data, pagination }
    // Si no, devolver array legacy
    return NextResponse.json(sales)
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    return NextResponse.json({ error: "Failed to fetch sales" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "sales", "create")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    const { prisma } = await import("@/lib/prisma")
    // Fase 3: sellerUserId exclusivamente desde sesión autenticada, ignorar valor del form
    const sellerUserId = permissionCheck.userId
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
          )
    const sale = await createSaleWithPrisma(prisma, { ...body, sellerUserId })

    return NextResponse.json(sale, { status: 201 })
  } catch (error) {
    if (error instanceof BranchAccessError)
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    if (error instanceof SalesDomainError || error instanceof CashDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode ?? 400 },
      )
    }

    return NextResponse.json(
      {
        error: "Failed to create sale",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
