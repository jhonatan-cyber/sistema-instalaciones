import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  const permission = await requirePermission(request, "reports", "view")
  if (isPermissionError(permission)) return permission

  const reports = await prisma.generatedReport.findMany({
    where: { userId: permission.userId },
    orderBy: { generatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      reportType: true,
      filename: true,
      deliveryEmail: true,
      deliveryStatus: true,
      deliveryError: true,
      generatedAt: true,
    },
  })

  return NextResponse.json(reports.map((report) => ({
    ...report,
    downloadUrl: `/api/reports/runs/${report.id}/download`,
  })))
}