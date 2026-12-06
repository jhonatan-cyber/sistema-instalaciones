import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { listCashRecordSalesWithPrisma } from "@/modules/cash/interface/api/list-cash-record-sales"
import { logger } from "@/lib/server/logger";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { prisma } = await import("@/lib/prisma")
    // Verificar permiso de lectura
    const permissionCheck = await requirePermission(request, "cash", "view");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const { id: cashRecordId } = await params;
    const sales = await listCashRecordSalesWithPrisma(prisma, cashRecordId)

    return NextResponse.json(sales);
  } catch (error) {
    if (error instanceof CashDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    logger.error("Error fetching cash record sales:", error);
    return NextResponse.json({ error: "Failed to fetch sales" }, { status: 500 });
  }
}
