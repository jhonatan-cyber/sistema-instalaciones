import { beforeEach, describe, expect, it, vi } from "vitest";

const updateManyMock = vi.fn();
const scheduleUpdateMock = vi.fn();
const generatedReportCreateMock = vi.fn();
const generatedReportUpdateMock = vi.fn();
const operationalEventCreateMock = vi.fn();
const transactionMock = vi.fn();
const getReportsSalesMock = vi.fn();
const getReportsWebSalesMock = vi.fn();
const generateReportWorkbookMock = vi.fn();
const sendReportEmailMock = vi.fn();
const fetchMock = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    scheduledReport: { updateMany: updateManyMock, update: scheduleUpdateMock },
    generatedReport: {
      create: generatedReportCreateMock,
      update: generatedReportUpdateMock,
    },
    operationalEvent: { create: operationalEventCreateMock },
    $transaction: transactionMock,
  },
}));

vi.mock("@/modules/reports/interface/api/get-reports-sales", () => ({
  getReportsSalesWithPrisma: getReportsSalesMock,
}));

vi.mock("@/modules/reports/interface/api/get-reports-web-sales", () => ({
  getReportsWebSalesWithPrisma: getReportsWebSalesMock,
}));
vi.mock("@/modules/reports/interface/api/get-reports-financial", () => ({
  getReportsFinancialWithPrisma: vi.fn(),
}));
vi.mock("@/modules/reports/interface/api/get-reports-inventory", () => ({
  getReportsInventoryWithPrisma: vi.fn(),
}));
vi.mock("./report-file", () => ({
  generateReportWorkbook: generateReportWorkbookMock,
}));
vi.mock("./report-email", () => ({ sendReportEmail: sendReportEmailMock }));

describe("scheduled report processing", () => {
  const schedule = {
    id: "schedule-1",
    userId: "user-1",
    name: "Resumen semanal",
    reportType: "sales",
    frequency: "weekly",
    deliveryEmail: "reports@example.com",
    filters: null,
    lastStatus: null,
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  };
  let savedReport: Record<string, unknown>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    savedReport = {};
    updateManyMock.mockResolvedValue({ count: 1 });
    scheduleUpdateMock.mockResolvedValue({ id: schedule.id });
    generatedReportCreateMock.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) => {
        savedReport = {
          id: "report-1",
          ...data,
          generatedAt: new Date("2026-12-05T07:00:00.000Z"),
        };
        return Promise.resolve(savedReport);
      },
    );
    generatedReportUpdateMock.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) => {
        savedReport = { ...savedReport, ...data };
        return Promise.resolve(savedReport);
      },
    );
    operationalEventCreateMock.mockResolvedValue({ id: "event-1" });
    transactionMock.mockImplementation((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    );
    getReportsSalesMock.mockResolvedValue({ totalSales: 125, salesByDay: [] });
    getReportsWebSalesMock.mockResolvedValue({
      totalSales: 125,
      ordersList: [],
    });
    generateReportWorkbookMock.mockResolvedValue(Buffer.from("xlsx"));
    sendReportEmailMock.mockResolvedValue({ messageId: "email-1" });
  });

  it("generates, stores, and emails a report with a downloadable history entry", async () => {
    const { processScheduledReport } =
      await import("./scheduled-report-service");
    const result = await processScheduledReport(schedule);

    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: schedule.id,
          userId: schedule.userId,
        }),
        data: { lastStatus: "processing" },
      }),
    );
    expect(generatedReportCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          reportType: "sales",
          deliveryStatus: "generated",
        }),
      }),
    );
    expect(sendReportEmailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "reports@example.com",
        content: Buffer.from("xlsx"),
      }),
    );
    expect(result).toMatchObject({
      id: "report-1",
      deliveryStatus: "delivered",
      downloadUrl: "/api/reports/runs/report-1/download",
    });
  });

  it("keeps the generated report downloadable when email delivery fails", async () => {
    sendReportEmailMock.mockRejectedValueOnce(new Error("Resend unavailable"));
    const { processScheduledReport } =
      await import("./scheduled-report-service");

    const result = await processScheduledReport(schedule);

    expect(result).toMatchObject({
      id: "report-1",
      deliveryStatus: "email_failed",
      deliveryError: "Resend unavailable",
    });
    expect(generatedReportUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          deliveryStatus: "email_failed",
          deliveryError: "Resend unavailable",
        },
      }),
    );
  });

  it("generates web sales using the shared report query adapter", async () => {
    const { processScheduledReport } =
      await import("./scheduled-report-service");
    const webSchedule = { ...schedule, reportType: "web-sales" };

    await processScheduledReport(webSchedule);

    expect(getReportsWebSalesMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(Date),
      expect.any(Date),
      null,
    );
  });

  it("generates scheduled analytics through the protected Go endpoint", async () => {
    vi.stubEnv("NEXTAUTH_URL", "http://localhost:5000");
    vi.stubEnv("CRON_SECRET", "cron-test-secret");
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ averageOrderValue: 125 }), { status: 200 }),
    );
    const { processScheduledReport } =
      await import("./scheduled-report-service");
    const analyticsSchedule = { ...schedule, reportType: "analytics" };

    await processScheduledReport(analyticsSchedule);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        href: expect.stringContaining(
          "/api/reports/analytics/scheduled?startDate=",
        ),
      }),
      expect.objectContaining({
        headers: { Authorization: "Bearer cron-test-secret" },
        cache: "no-store",
      }),
    );
    expect(generatedReportCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          reportType: "analytics",
          reportData: { averageOrderValue: 125 },
        }),
      }),
    );
  });

  it("uses complete prior calendar periods for each frequency", async () => {
    const { getScheduledReportPeriod } =
      await import("./scheduled-report-service");
    const now = new Date("2026-03-01T12:00:00.000Z");

    expect(getScheduledReportPeriod("daily", now)).toEqual({
      startDate: "2026-02-28",
      endDate: "2026-02-28",
    });
    expect(getScheduledReportPeriod("weekly", now)).toEqual({
      startDate: "2026-02-22",
      endDate: "2026-02-28",
    });
    expect(getScheduledReportPeriod("monthly", now)).toEqual({
      startDate: "2026-02-01",
      endDate: "2026-02-28",
    });
  });
});
