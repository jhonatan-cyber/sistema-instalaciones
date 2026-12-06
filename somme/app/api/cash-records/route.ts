import { NextRequest, NextResponse } from "next/server"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { createCashRecordWithPrisma } from "@/modules/cash/interface/api/create-cash-record"
import { listCashRecordsWithPrisma } from "@/modules/cash/interface/api/list-cash-records"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "cash", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { searchParams } = new URL(request.url)
    const filters = {
      search: searchParams.get("search"),
      branchId: searchParams.get("branchId") ?? searchParams.get("branch"),
      startDate: searchParams.get("startDate"),
      endDate: searchParams.get("endDate"),
      status: searchParams.get("status"),
      month: searchParams.get("month"),
    }

    const { prisma } = await import("@/lib/prisma")
    const listedCashRecords = await listCashRecordsWithPrisma(prisma, filters)
    return NextResponse.json(listedCashRecords)

  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch cash records" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "cash", "create")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const body = await request.json()
    const { prisma } = await import("@/lib/prisma")
    const cashRecord = await createCashRecordWithPrisma(prisma, body)

    return NextResponse.json(cashRecord, { status: 201 })
  } catch (error) {
    if (error instanceof CashDomainError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({
      error: "Failed to create cash record",
      details: error instanceof Error ? error.message : "Unknown error",
    }, { status: 500 })
  }
}
