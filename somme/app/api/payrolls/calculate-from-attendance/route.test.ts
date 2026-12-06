import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const calculatePayrollFromAttendanceWithPrismaMock = vi.fn()

vi.mock("@/modules/payrolls/interface/api/payrolls", () => ({
  calculatePayrollFromAttendanceWithPrisma: calculatePayrollFromAttendanceWithPrismaMock,
}))

describe("/api/payrolls/calculate-from-attendance", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates attendance-based payroll calculation to the module", async () => {
    calculatePayrollFromAttendanceWithPrismaMock.mockResolvedValueOnce({
      userId: "user-1",
      attendanceSummary: { totalDays: 20 },
    })

    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/payrolls/calculate-from-attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "user-1",
          periodStart: "2026-04-01",
          periodEnd: "2026-04-30",
        }),
      }) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      userId: "user-1",
      attendanceSummary: { totalDays: 20 },
    })
  })
})

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
