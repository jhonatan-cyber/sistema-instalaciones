import { NextRequest, NextResponse } from "next/server"

import { prisma } from "@/lib/prisma"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const permissionCheck = await requirePermission(request, "quotations", "view")
  if (isPermissionError(permissionCheck)) {
    return permissionCheck
  }

  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")?.trim() || ""
    const status = searchParams.get("status")?.trim() || "all"
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"))
    const limit = Math.min(100, Math.max(10, parseInt(searchParams.get("limit") || "50")))
    const offset = (page - 1) * limit

    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { code: { contains: search, mode: "insensitive" } },
        { customerName: { contains: search, mode: "insensitive" } },
        { customerEmail: { contains: search, mode: "insensitive" } },
        { company: { contains: search, mode: "insensitive" } },
      ]
    }

    if (status !== "all") {
      if (status === "in_progress") {
        where.status = {
          in: ["in_progress", "reviewing", "quoted", "contacted"],
        }
      } else if (status === "closed") {
        where.status = {
          in: ["closed", "rejected"],
        }
      } else {
        where.status = status
      }
    }

    // Obtener total de registros para paginación y estadísticas
    const totalCount = await prisma.storeQuotationRequest.count({ where })
    
    const requests = await prisma.storeQuotationRequest.findMany({
      where,
      include: {
        items: true,
        processedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: offset,
      take: limit,
    })

    // Calcular estadísticas de forma optimizada
    const stats = await prisma.storeQuotationRequest.groupBy({
      by: ['status'],
      where,
      _count: true,
    })

    const statsFormatted = stats.reduce(
      (acc: Record<string, number>, stat) => {
        acc[stat.status] = stat._count
        acc.total = (acc.total ?? 0) + stat._count
        return acc
      },
      { total: 0 } as Record<string, number>,
    )

    const totalPages = Math.ceil(totalCount / limit)

    return NextResponse.json({ 
      data: requests, 
      stats: statsFormatted,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      }
    })
  } catch (error) {
    // Logging mejorado con contexto
    const timestamp = new Date().toISOString()
    const errorId = Math.random().toString(36).slice(2, 9)
    
    // Log error without console.error for production
    const errorDetails = {
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error,
      userAgent: request.headers.get('user-agent'),
      ip: request.headers.get('x-forwarded-for') || 'unknown'
    }
    
    // Use a proper logging service in production


    // Respuesta específica según tipo de error
    if (error instanceof Error) {
      if (error.message.includes('database')) {
        return NextResponse.json(
          { 
            error: "Error en la base de datos. Por favor, intente nuevamente.",
            errorId,
            retryable: true
          },
          { status: 503 },
        )
      }
      
      if (error.message.includes('timeout')) {
        return NextResponse.json(
          { 
            error: "La consulta tomó demasiado tiempo. Por favor, refine los filtros.",
            errorId,
            retryable: false
          },
          { status: 408 },
        )
      }
    }

    return NextResponse.json(
      { 
        error: "No se pudieron cargar las solicitudes. Por favor, contacte al soporte.",
        errorId,
        retryable: false
      },
      { status: 500 },
    )
  }
}
