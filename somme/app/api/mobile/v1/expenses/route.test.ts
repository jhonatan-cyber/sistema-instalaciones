import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  requirePermissionMock,
  resolveMobileBranchIdMock,
  createExpenseWithPrismaMock,
  listExpensesWithPrismaMock,
  loggerErrorMock,
} = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  resolveMobileBranchIdMock: vi.fn(),
  createExpenseWithPrismaMock: vi.fn(),
  listExpensesWithPrismaMock: vi.fn(),
  loggerErrorMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/prisma", () => ({ prisma: { client: "test" } }))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("@/modules/expenses/interface/api/create-expense", () => ({
  createExpenseWithPrisma: createExpenseWithPrismaMock,
}))
vi.mock("@/modules/expenses/interface/api/list-expenses", () => ({
  listExpensesWithPrisma: listExpensesWithPrismaMock,
}))
vi.mock("../_lib/branch-access", () => ({ resolveMobileBranchId: resolveMobileBranchIdMock }))

describe("/api/mobile/v1/expenses", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "owner" })
    resolveMobileBranchIdMock.mockResolvedValue("branch-1")
    createExpenseWithPrismaMock.mockResolvedValue({ id: "expense-1" })
    listExpensesWithPrismaMock.mockResolvedValue([])
  })

  it("forces the responsible user and branch when creating an expense", async () => {
    createExpenseWithPrismaMock.mockResolvedValue({
      id: "expense-1",
      amount: { toString: () => "25.00" },
    })
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/expenses", {
        method: "POST",
        body: JSON.stringify({
          date: "2026-12-02",
          description: "Compra de insumos",
          amount: 25,
          category: "Insumos",
          responsibleUserId: "attacker-user",
          branchId: "branch-1",
        }),
      }) as NextRequest,
    )

    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ id: "expense-1", amount: "25.00" })
    expect(createExpenseWithPrismaMock).toHaveBeenCalledWith(
      { client: "test" },
      expect.objectContaining({
        responsibleUserId: "user-1",
        branchId: "branch-1",
        amount: 25,
      }),
    )
  })

  it("filters expense queries to the resolved branch", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/expenses?category=Insumos") as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(listExpensesWithPrismaMock).toHaveBeenCalledWith(
      { client: "test" },
      expect.objectContaining({ category: "Insumos", branchId: "branch-1" }),
    )
  })

  it("serializes Prisma decimal amounts as strings for mobile consumers", async () => {
    listExpensesWithPrismaMock.mockResolvedValue([
      { id: "expense-1", amount: { toString: () => "125.50" } },
    ])
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/expenses") as NextRequest,
    )

    expect(await response.json()).toEqual([{ id: "expense-1", amount: "125.50" }])
  })
})