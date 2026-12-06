import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getPayrollPaymentWithPrismaMock = vi.fn()
const markPayrollAsPaidWithPrismaMock = vi.fn()

vi.mock("@/modules/payrolls/interface/api/payrolls", () => ({
  getPayrollPaymentWithPrisma: getPayrollPaymentWithPrismaMock,
  markPayrollAsPaidWithPrisma: markPayrollAsPaidWithPrismaMock,
}))

describe("/api/payrolls/[id]/payment", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates payroll payment reads to the payrolls module", async () => {
    getPayrollPaymentWithPrismaMock.mockResolvedValueOnce({
      id: "payroll-1",
      status: "pending",
    });

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/payrolls/payroll-1/payment") as NextRequest,
      { params: Promise.resolve({ id: "payroll-1" }) },
    )

    expect(response.status).toBe(200)
    expect(getPayrollPaymentWithPrismaMock).toHaveBeenCalledWith("payroll-1")
  });

  it("delegates payroll payment updates to the payrolls module", async () => {
    markPayrollAsPaidWithPrismaMock.mockResolvedValueOnce({
      id: "payroll-1",
      status: "paid",
    });

    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/payrolls/payroll-1/payment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          paymentMethod: "bank",
          paymentDate: "2026-04-25",
        }),
      }) as NextRequest,
      { params: Promise.resolve({ id: "payroll-1" }) },
    )

    expect(response.status).toBe(200)
    expect(markPayrollAsPaidWithPrismaMock).toHaveBeenCalledWith("payroll-1", {
      paymentMethod: "bank",
      paymentDate: "2026-04-25",
    })
  });
});

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
