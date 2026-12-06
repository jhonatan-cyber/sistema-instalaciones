import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { isPermissionError, requirePermission } from "@/lib/api-permissions";
import { prisma } from "@/lib/prisma";

const ScheduleSchema = z.object({
  name: z.string().trim().min(3).max(100),
  reportType: z.enum(["sales", "web-sales", "inventory", "financial", "analytics"]),
  frequency: z.enum(["daily", "weekly", "monthly"]),
  deliveryEmail: z.string().email().optional().or(z.literal("")),
  filters: z.record(z.string(), z.unknown()).optional(),
});

function nextRun(frequency: string) {
  const date = new Date();
  if (frequency === "daily") date.setDate(date.getDate() + 1);
  else if (frequency === "weekly") date.setDate(date.getDate() + 7);
  else date.setMonth(date.getMonth() + 1);
  date.setHours(7, 0, 0, 0);
  return date;
}

export async function GET(request: NextRequest) {
  const permission = await requirePermission(request, "reports", "view");
  if (isPermissionError(permission)) return permission;
  return NextResponse.json(await prisma.scheduledReport.findMany({
    where: { userId: permission.userId }, orderBy: { createdAt: "desc" },
  }));
}

export async function POST(request: NextRequest) {
  const permission = await requirePermission(request, "reports", "create");
  if (isPermissionError(permission)) return permission;
  const parsed = ScheduleSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Configuración de reporte inválida", details: parsed.error.flatten() }, { status: 400 });
  const schedule = await prisma.scheduledReport.create({ data: {
    ...parsed.data,
    deliveryEmail: parsed.data.deliveryEmail || null,
    filters: parsed.data.filters as Prisma.InputJsonValue | undefined,
    userId: permission.userId,
    nextRunAt: nextRun(parsed.data.frequency),
  }});
  return NextResponse.json(schedule, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const permission = await requirePermission(request, "reports", "edit");
  if (isPermissionError(permission)) return permission;
  const body = z.object({ id: z.string().uuid(), enabled: z.boolean() }).safeParse(await request.json());
  if (!body.success) return NextResponse.json({ error: "Actualización inválida" }, { status: 400 });
  const result = await prisma.scheduledReport.updateMany({ where: { id: body.data.id, userId: permission.userId }, data: { enabled: body.data.enabled } });
  return result.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Reporte no encontrado" }, { status: 404 });
}

export async function DELETE(request: NextRequest) {
  const permission = await requirePermission(request, "reports", "delete");
  if (isPermissionError(permission)) return permission;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID requerido" }, { status: 400 });
  await prisma.scheduledReport.deleteMany({ where: { id, userId: permission.userId } });
  return NextResponse.json({ ok: true });
}
