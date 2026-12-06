import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const reportPayrollsWithPrismaMock = vi.fn()

vi.mock("@/modules/payrolls/interface/api/payrolls", () => ({
  reportPayrollsWithPrisma: reportPayrollsWithPrismaMock,
}))

describe("/api/payrolls/report", () => {
  it("delegates payroll reporting to the payrolls module", async () => {
    reportPayrollsWithPrismaMock.mockResolvedValueOnce({
      period: { startDate: "2026-04-01", endDate: "2026-04-30" },
      summary: {
        totalPayrolls: 0,
        totalGrossPay: 0,
        totalNetPay: 0,
        totalDeductions: 0,
        totalCommissions: 0,
        byStatus: { pending: 0, approved: 0, paid: 0 },
      },
      byUser: [],
    })

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/payrolls/report?startDate=2026-04-01&endDate=2026-04-30&status=paid",
      ) as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(reportPayrollsWithPrismaMock).toHaveBeenCalledWith({
      startDate: "2026-04-01",
      endDate: "2026-04-30",
      status: "paid",
    })
  })
})

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
