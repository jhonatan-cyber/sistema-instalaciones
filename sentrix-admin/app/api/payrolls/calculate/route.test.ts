import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const calculatePayrollWithPrismaMock = vi.fn()

vi.mock("@/modules/payrolls/interface/api/payrolls", () => ({
  calculatePayrollWithPrisma: calculatePayrollWithPrismaMock,
}))

describe("/api/payrolls/calculate", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates payroll calculation to the payrolls module", async () => {
    calculatePayrollWithPrismaMock.mockResolvedValueOnce({
      userId: "user-1",
      calculation: { netPay: 100 },
    })

    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/payrolls/calculate", {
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
      calculation: { netPay: 100 },
    })
  })
})

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
