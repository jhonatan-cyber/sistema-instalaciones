import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(_request, "clients", "view");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params;

    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        sales: {
          select: {
            id: true,
            date: true,
            total: true,
            status: true,
            paymentMethod: true,
            branchId: true,
            branch: { select: { name: true } },
            installationStatus: true,
          },
          orderBy: { date: "desc" },
          take: 50,
        },
        quotations: {
          select: {
            id: true,
            date: true,
            total: true,
            status: true,
            validUntil: true,
            convertedToSaleId: true,
          },
          orderBy: { date: "desc" },
          take: 50,
        },
        installations: {
          select: {
            id: true,
            scheduledAt: true,
            status: true,
            completedAt: true,
            serviceType: true,
            sale: { select: { id: true, total: true } },
          },
          orderBy: { scheduledAt: "desc" },
          take: 50,
        },
      },
    });

    if (!client) {
      return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
    }

    // Compute summary stats
    const totalSales = client.sales.length;
    const totalQuotations = client.quotations.length;
    const convertedQuotations = client.quotations.filter((q) => q.convertedToSaleId).length;
    const totalInstallationCost = client.installations.reduce(
      (sum, i) => sum + Number(i.sale?.total ?? 0),
      0,
    );
    const pendingInstallations = client.installations.filter(
      (i) => i.status === "pendiente" || i.status === "en_progreso",
    ).length;
    const completedInstallations = client.installations.filter(
      (i) => i.status === "completada",
    ).length;

    return NextResponse.json({
      ...client,
      createdAt: client.createdAt.toISOString(),
      sales: client.sales.map((s) => ({
        ...s,
        date: s.date.toISOString(),
      })),
      quotations: client.quotations.map((q) => ({
        ...q,
        date: q.date.toISOString(),
        validUntil: q.validUntil.toISOString(),
      })),
      installations: client.installations.map((i) => ({
        ...i,
        scheduledAt: i.scheduledAt.toISOString(),
        completedAt: i.completedAt?.toISOString() ?? null,
      })),
      summary: {
        totalSales,
        totalQuotations,
        convertedQuotations,
        totalInstallationCost,
        pendingInstallations,
        completedInstallations,
      },
    });
  } catch (error) {
    logger.error("Error fetching client profile:", error);
    return NextResponse.json(
      { error: "Error al obtener perfil del cliente" },
      { status: 500 },
    );
  }
}
