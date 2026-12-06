import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const generatePayrollsWithPrismaMock = vi.fn()

vi.mock("@/modules/payrolls/interface/api/payrolls", () => ({
  generatePayrollsWithPrisma: generatePayrollsWithPrismaMock,
}))

describe("/api/payrolls/generate", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates payroll generation to the module", async () => {
    generatePayrollsWithPrismaMock.mockResolvedValueOnce([
      { userId: "user-1" },
      { userId: "user-2" },
    ])

    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/payrolls/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          periodStart: "2026-04-01",
          periodEnd: "2026-04-30",
          userIds: ["user-1", "user-2"],
        }),
      }) as unknown as NextRequest,
    )

    expect(response.status).toBe(201)
    await expect(response.json()).resolves.toEqual({
      message: "Se generaron 2 planillas",
      payrolls: [{ userId: "user-1" }, { userId: "user-2" }],
    })
  })
})

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
