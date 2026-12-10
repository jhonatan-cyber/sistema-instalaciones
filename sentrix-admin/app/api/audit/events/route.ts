import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const access = await requirePermission(request, "audit", "view")
    if (isPermissionError(access)) return access

    const searchParams = new URL(request.url).searchParams
    const requestedPage = Number(searchParams.get("page"))
    const requestedLimit = Number(searchParams.get("limit"))
    const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
    const limit = Number.isInteger(requestedLimit) && requestedLimit > 0
      ? Math.min(requestedLimit, 100)
      : 50

    const { prisma } = await import("@/lib/prisma")
    const [events, total] = await Promise.all([
      prisma.auditEvent.findMany({
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          entityType: true,
          entityId: true,
          action: true,
          userId: true,
          correlationId: true,
          createdAt: true,
        },
      }),
      prisma.auditEvent.count(),
    ])

    return NextResponse.json({
      data: events,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    })
  } catch (error) {
    logger.error("Failed to list audit events:", error)
    return NextResponse.json({ error: "No se pudo cargar el registro de auditoría" }, { status: 500 })
  }
}