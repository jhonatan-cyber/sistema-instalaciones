import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isPermissionError, requirePermission } from "@/lib/api-permissions";
import { prisma } from "@/lib/prisma";
import { processScheduledReport } from "@/lib/reports/scheduled-report-service";

export async function POST(request: NextRequest) {
  const permission = await requirePermission(request, "reports", "edit");
  if (isPermissionError(permission)) return permission;
  const parsed = z.object({ id: z.string().uuid() }).safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  const schedule = await prisma.scheduledReport.findFirst({ where: { id: parsed.data.id, userId: permission.userId } });
  if (!schedule) return NextResponse.json({ error: "Reporte no encontrado" }, { status: 404 });
  try {
    return NextResponse.json(await processScheduledReport(schedule, permission.userId));
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo generar el reporte.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
