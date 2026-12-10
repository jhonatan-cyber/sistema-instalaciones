import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const exportPayrollsWithPrismaMock = vi.fn()

vi.mock("@/modules/payrolls/interface/api/payrolls", () => ({
  exportPayrollsWithPrisma: exportPayrollsWithPrismaMock,
}))

describe("/api/payrolls/export", () => {
  it("delegates payroll export data loading to the payrolls module", async () => {
    exportPayrollsWithPrismaMock.mockResolvedValueOnce([])

    const { GET } = await import("./route")
    const response = await GET({
      nextUrl: new URL(
        "http://localhost/api/payrolls/export?startDate=2026-04-01&endDate=2026-04-30&format=excel",
      ),
    } as NextRequest)

    expect(response.status).toBe(200)
    expect(exportPayrollsWithPrismaMock).toHaveBeenCalledWith({
      startDate: "2026-04-01",
      endDate: "2026-04-30",
    })
  })
})

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
