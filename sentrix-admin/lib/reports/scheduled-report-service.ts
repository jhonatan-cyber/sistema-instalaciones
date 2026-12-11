import { Prisma, type PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getReportsWebSalesWithPrisma } from "@/modules/reports/interface/api/get-reports-web-sales";
import { getReportsFinancialWithPrisma } from "@/modules/reports/interface/api/get-reports-financial";
import { getReportsInventoryWithPrisma } from "@/modules/reports/interface/api/get-reports-inventory";
import { getReportsSalesWithPrisma } from "@/modules/reports/interface/api/get-reports-sales";
import { generateReportWorkbook } from "./report-file";
import { sendReportEmail } from "./report-email";

type ScheduledReport = {
  id: string;
  userId: string;
  name: string;
  reportType: string;
  frequency: string;
  deliveryEmail: string | null;
  filters?: Prisma.JsonValue | null;
  updatedAt?: Date;
  lastStatus?: string | null;
};

type ReportPeriod = { startDate: string; endDate: string };
type JsonRecord = Record<string, unknown>;

async function getScheduledAnalytics(filters: {
  startDate: string;
  endDate: string;
  branchId: string | null;
}): Promise<JsonRecord> {
  const appUrl =
    process.env.NEXTAUTH_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  const cronSecret = process.env.CRON_SECRET;
  if (!appUrl || !cronSecret) {
    throw new Error(
      "NEXTAUTH_URL y CRON_SECRET son necesarios para generar analytics programados.",
    );
  }

  const endpoint = new URL("/api/reports/analytics/scheduled", appUrl);
  endpoint.searchParams.set("startDate", filters.startDate);
  endpoint.searchParams.set("endDate", filters.endDate);
  if (filters.branchId) endpoint.searchParams.set("branchId", filters.branchId);

  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${cronSecret}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("No se pudo generar el reporte de analytics programado.");
  }
  return (await response.json()) as JsonRecord;
}

function asRecord(value: unknown): JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function asDateFilter(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return undefined;
  return Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) ? undefined : value;
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getScheduledReportPeriod(
  frequency: string,
  from = new Date(),
): ReportPeriod {
  const today = new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()),
  );
  const end = new Date(today);
  end.setUTCDate(end.getUTCDate() - 1);

  if (frequency === "daily")
    return { startDate: dateKey(end), endDate: dateKey(end) };
  if (frequency === "weekly") {
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 6);
    return { startDate: dateKey(start), endDate: dateKey(end) };
  }
  if (frequency === "monthly") {
    const start = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1),
    );
    const monthEnd = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0),
    );
    return { startDate: dateKey(start), endDate: dateKey(monthEnd) };
  }
  throw new Error("La frecuencia del reporte no es válida.");
}

function getReportFilename(name: string, period: ReportPeriod): string {
  const slug =
    name
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "reporte";
  return `${slug}-${period.startDate}-${period.endDate}.xlsx`;
}

async function buildScheduledReportData(
  client: PrismaClient,
  schedule: ScheduledReport,
  period: ReportPeriod,
): Promise<JsonRecord> {
  const filters = asRecord(schedule.filters);
  const startDate = asDateFilter(filters.startDate) ?? period.startDate;
  const endDate = asDateFilter(filters.endDate) ?? period.endDate;
  const branchId =
    typeof filters.branchId === "string" && filters.branchId
      ? filters.branchId
      : null;
  const compare = filters.compare === true;

  switch (schedule.reportType) {
    case "sales":
      return (await getReportsSalesWithPrisma(client, {
        startDate,
        endDate,
        branchId,
        compare,
        compareStartDate: asDateFilter(filters.compareStartDate) ?? null,
        compareEndDate: asDateFilter(filters.compareEndDate) ?? null,
      })) as JsonRecord;
    case "web-sales": {
      const start = new Date(`${startDate}T00:00:00.000Z`);
      const end = new Date(`${endDate}T23:59:59.999Z`);
      return (await getReportsWebSalesWithPrisma(
        client,
        start,
        end,
        branchId,
      )) as JsonRecord;
    }
    case "inventory":
      return (await getReportsInventoryWithPrisma(client, {
        branchId,
        categoryId:
          typeof filters.categoryId === "string" ? filters.categoryId : null,
        compare,
      })) as JsonRecord;
    case "financial":
      return (await getReportsFinancialWithPrisma(client, {
        startDate,
        endDate,
        branchId,
        compare,
      })) as JsonRecord;
    case "analytics":
      return await getScheduledAnalytics({ startDate, endDate, branchId });
    default:
      throw new Error("El tipo de reporte no está soportado.");
  }
}

function nextRunAt(frequency: string, from: Date): Date {
  const next = new Date(from);
  if (frequency === "daily") next.setDate(next.getDate() + 1);
  else if (frequency === "weekly") next.setDate(next.getDate() + 7);
  else next.setMonth(next.getMonth() + 1);
  next.setHours(7, 0, 0, 0);
  return next;
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message.slice(0, 500)
    : "Error desconocido al generar el reporte.";
}

async function recordGenerationFailure(
  schedule: ScheduledReport,
  userId: string,
  date: Date,
  error: unknown,
) {
  await prisma.$transaction([
    prisma.scheduledReport.update({
      where: { id: schedule.id },
      data: {
        lastRunAt: date,
        lastStatus: "failed",
        nextRunAt: nextRunAt(schedule.frequency, date),
      },
    }),
    prisma.operationalEvent.create({
      data: {
        level: "error",
        category: "scheduled_report",
        userId,
        message: `No se pudo generar el reporte programado: ${schedule.name}`,
        route: "/reports",
        metadata: {
          scheduleId: schedule.id,
          reportType: schedule.reportType,
          error: errorMessage(error),
        },
      },
    }),
  ]);
}

export async function processScheduledReport(
  schedule: ScheduledReport,
  userId = schedule.userId,
) {
  const executedAt = new Date();
  const claim = await prisma.scheduledReport.updateMany({
    where: {
      id: schedule.id,
      userId,
      OR: [
        { lastStatus: null },
        { lastStatus: { not: "processing" } },
        {
          lastStatus: "processing",
          updatedAt: { lt: new Date(executedAt.getTime() - 30 * 60 * 1000) },
        },
      ],
    },
    data: { lastStatus: "processing" },
  });
  if (!claim.count)
    throw new Error(
      "Este reporte ya se está ejecutando. Inténtalo nuevamente más tarde.",
    );

  let run: Awaited<ReturnType<typeof prisma.generatedReport.create>>;
  let reportData: JsonRecord;
  let content: Buffer;
  let period: ReportPeriod;
  try {
    period = getScheduledReportPeriod(schedule.frequency, executedAt);
    reportData = await buildScheduledReportData(prisma, schedule, period);
    content = await generateReportWorkbook(
      schedule.name,
      reportData,
      executedAt,
    );
    const serializableData = JSON.parse(
      JSON.stringify(reportData),
    ) as Prisma.InputJsonValue;
    run = await prisma.generatedReport.create({
      data: {
        userId,
        scheduleId: schedule.id,
        name: schedule.name,
        reportType: schedule.reportType,
        filename: getReportFilename(schedule.name, period),
        reportData: serializableData,
        deliveryEmail: schedule.deliveryEmail,
        deliveryStatus: "generated",
      },
    });
  } catch (error) {
    await recordGenerationFailure(schedule, userId, executedAt, error);
    throw error;
  }

  let deliveryStatus = "available_in_app";
  let deliveryError: string | null = null;
  if (schedule.deliveryEmail) {
    try {
      await sendReportEmail({
        to: schedule.deliveryEmail,
        reportName: schedule.name,
        filename: run.filename,
        content,
      });
      deliveryStatus = "delivered";
    } catch (error) {
      deliveryStatus = "email_failed";
      deliveryError = errorMessage(error);
    }
  }

  const [updatedRun] = await prisma.$transaction([
    prisma.generatedReport.update({
      where: { id: run.id },
      data: { deliveryStatus, deliveryError },
    }),
    prisma.scheduledReport.update({
      where: { id: schedule.id },
      data: {
        lastRunAt: executedAt,
        lastStatus: deliveryStatus,
        nextRunAt: nextRunAt(schedule.frequency, executedAt),
      },
    }),
    prisma.operationalEvent.create({
      data: {
        level: deliveryStatus === "email_failed" ? "warning" : "info",
        category: "scheduled_report",
        userId,
        message:
          deliveryStatus === "email_failed"
            ? `Reporte generado, pero no se pudo enviar: ${schedule.name}`
            : `Reporte programado listo: ${schedule.name}`,
        route: "/reports",
        metadata: {
          scheduleId: schedule.id,
          generatedReportId: run.id,
          reportType: schedule.reportType,
          deliveryEmail: schedule.deliveryEmail,
          deliveryStatus,
          ...(deliveryError ? { error: deliveryError } : {}),
        },
      },
    }),
  ]);

  return {
    id: updatedRun.id,
    name: updatedRun.name,
    reportType: updatedRun.reportType,
    filename: updatedRun.filename,
    generatedAt: updatedRun.generatedAt,
    deliveryEmail: updatedRun.deliveryEmail,
    deliveryStatus: updatedRun.deliveryStatus,
    deliveryError: updatedRun.deliveryError,
    downloadUrl: `/api/reports/runs/${updatedRun.id}/download`,
  };
}
