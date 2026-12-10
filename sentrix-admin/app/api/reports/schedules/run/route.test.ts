import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const findScheduleMock = vi.fn()
const requirePermissionMock = vi.fn()
const processScheduledReportMock = vi.fn()
const updateScheduleMock = vi.fn()
const createEventMock = vi.fn()
const transactionMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {
    scheduledReport: { findFirst: findScheduleMock, update: updateScheduleMock },
    operationalEvent: { create: createEventMock },
    $transaction: transactionMock,
  },
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Error && "status" in result,
}))

vi.mock("@/lib/reports/scheduled-report-service", () => ({
  processScheduledReport: processScheduledReportMock,
}))

describe("POST /api/reports/schedules/run", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1" })
    updateScheduleMock.mockResolvedValue({ id: "00000000-0000-4000-8000-000000000001" })
    createEventMock.mockResolvedValue({ id: "event-1" })
    transactionMock.mockImplementation((operations: Promise<unknown>[]) => Promise.all(operations))
    findScheduleMock.mockResolvedValue({
      id: "00000000-0000-4000-8000-000000000001",
      userId: "user-1",
      name: "Resumen semanal",
      reportType: "sales",
      frequency: "weekly",
      deliveryEmail: "reports@example.com",
    })
    processScheduledReportMock.mockResolvedValue({
      id: "00000000-0000-4000-8000-000000000002",
      filename: "resumen-semanal.xlsx",
      deliveryStatus: "delivered",
      downloadUrl: "/api/reports/runs/00000000-0000-4000-8000-000000000002/download",
    })
  })

  it("generates a report, delivers it, and returns its download reference", async () => {
    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/reports/schedules/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "00000000-0000-4000-8000-000000000001" }),
      }) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(processScheduledReportMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: "00000000-0000-4000-8000-000000000001" }),
      "user-1",
    )
    await expect(response.json()).resolves.toMatchObject({
      deliveryStatus: "delivered",
      downloadUrl: "/api/reports/runs/00000000-0000-4000-8000-000000000002/download",
    })
  })
})