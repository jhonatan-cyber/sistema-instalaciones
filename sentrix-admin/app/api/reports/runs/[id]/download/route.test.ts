import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const findReportMock = vi.fn()
const requirePermissionMock = vi.fn()
const generateReportWorkbookMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: { generatedReport: { findFirst: findReportMock } },
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Error && "status" in result,
}))

vi.mock("@/lib/reports/report-file", () => ({
  generateReportWorkbook: generateReportWorkbookMock,
  REPORT_XLSX_MIME_TYPE: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}))

describe("GET /api/reports/runs/[id]/download", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1" })
    findReportMock.mockResolvedValue({
      id: "report-1",
      userId: "user-1",
      name: "Resumen semanal",
      filename: "resumen-semanal.xlsx",
      reportData: { totalSales: 125 },
      generatedAt: new Date("2026-12-05T07:00:00.000Z"),
    })
    generateReportWorkbookMock.mockResolvedValue(Buffer.from("xlsx-content"))
  })

  it("downloads an Excel file scoped to the authenticated user", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/reports/runs/report-1/download") as unknown as NextRequest,
      { params: Promise.resolve({ id: "report-1" }) },
    )

    expect(findReportMock).toHaveBeenCalledWith({ where: { id: "report-1", userId: "user-1" } })
    expect(response.headers.get("Content-Type")).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    expect(response.headers.get("Content-Disposition")).toContain("resumen-semanal.xlsx")
    expect(Buffer.from(await response.arrayBuffer()).toString()).toBe("xlsx-content")
  })

  it("does not reveal reports owned by another user", async () => {
    findReportMock.mockResolvedValueOnce(null)
    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/reports/runs/report-1/download") as unknown as NextRequest,
      { params: Promise.resolve({ id: "report-1" }) },
    )

    expect(response.status).toBe(404)
    expect(generateReportWorkbookMock).not.toHaveBeenCalled()
  })
})