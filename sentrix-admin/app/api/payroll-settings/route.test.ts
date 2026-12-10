import { beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"

const mocks = vi.hoisted(() => ({
  requirePermission: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: mocks.requirePermission,
  isPermissionError: (value: unknown) => value instanceof Response,
}))
vi.mock("@/lib/prisma", () => ({
  prisma: { payrollSettings: { findMany: mocks.findMany, count: mocks.count } },
}))

beforeEach(() => {
  vi.clearAllMocks()
  mocks.requirePermission.mockResolvedValue({ userId: "admin" })
  mocks.findMany.mockResolvedValue([{
    userId: "employee-1",
    salaryType: "monthly",
    baseSalary: 2400,
    hourlyRate: 0,
    standardHoursPerDay: 8,
    standardDaysPerWeek: 5,
    overtimeEnabled: true,
    overtimeMultiplier: 1.5,
    salesCommissionRate: 0,
    installCommissionRate: 0,
    taxRate: 0,
    socialSecurityRate: 0,
    transportAllowance: 0,
    foodAllowance: 0,
    updatedAt: new Date("2026-12-05T12:00:00.000Z"),
    user: { id: "employee-1", firstName: "Ana", lastName: "Pérez" },
  }])
  mocks.count.mockResolvedValue(1)
})

describe("GET /api/payroll-settings", () => {
  it("lists settings for mobile keyed by user ID and requires payroll view permission", async () => {
    const { GET } = await import("./route")

    const response = await GET(new NextRequest("http://localhost/api/payroll-settings?page=0&limit=500"))

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      data: [{
        id: "employee-1",
        userId: "employee-1",
        salaryType: "monthly",
        baseSalary: 2400,
        user: { id: "employee-1", firstName: "Ana", lastName: "Pérez" },
      }],
      pagination: { page: 1, limit: 100, total: 1, totalPages: 1 },
    })
    expect(mocks.requirePermission).toHaveBeenCalledWith(expect.anything(), "payrolls", "view")
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      orderBy: { updatedAt: "desc" },
      skip: 0,
      take: 100,
      select: expect.objectContaining({
        userId: true,
        baseSalary: true,
        user: { select: { id: true, firstName: true, lastName: true } },
      }),
    }))
  })
})