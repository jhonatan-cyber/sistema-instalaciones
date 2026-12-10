import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"

const EventSchema = z.object({
  level: z.enum(["info", "warn", "error", "critical"]), category: z.string().min(1).max(80),
  message: z.string().min(1).max(500), route: z.string().max(200).optional(), metadata: z.unknown().optional(),
})

export async function POST(request: NextRequest) {
  const permission = await requirePermission(request, "dashboard", "view")
  if (isPermissionError(permission)) return permission
  const parsed = EventSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: "Evento inválido" }, { status: 400 })
  const { prisma } = await import("@/lib/prisma")
  const event = await prisma.operationalEvent.create({ data: {
    ...parsed.data, userId: permission.userId,
    metadata: parsed.data.metadata as import("@prisma/client").Prisma.InputJsonValue | undefined,
  } })
  return NextResponse.json(event, { status: 201 })
}

export async function GET(request: NextRequest) {
  const permission = await requirePermission(request, "dashboard", "view")
  if (isPermissionError(permission)) return permission
  const { prisma } = await import("@/lib/prisma")
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const [events, errors, syncErrors] = await Promise.all([
    prisma.operationalEvent.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.operationalEvent.count({ where: { createdAt: { gte: since }, level: { in: ["error", "critical"] } } }),
    prisma.operationalEvent.count({ where: { createdAt: { gte: since }, category: "sync", level: { in: ["error", "critical"] } } }),
  ])
  return NextResponse.json({ events, summary: { errors, syncErrors, periodHours: 24 } })
}
