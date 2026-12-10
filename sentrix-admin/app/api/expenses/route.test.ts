import { beforeEach, describe, expect, it, vi } from "vitest"
import { ExpenseDomainError } from "@/modules/expenses/domain/errors"

const listExpensesWithPrismaMock = vi.fn()
const createExpenseWithPrismaMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/expenses/interface/api/list-expenses", () => ({
  listExpensesWithPrisma: listExpensesWithPrismaMock,
}))

vi.mock("@/modules/expenses/interface/api/create-expense", () => ({
  createExpenseWithPrisma: createExpenseWithPrismaMock,
}))

function createPostRequest(body: unknown) {
  return new Request("http://localhost/api/expenses", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  })
}

describe("/api/expenses", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("lists expenses through the adapter", async () => {
    listExpensesWithPrismaMock.mockResolvedValueOnce([{ id: "expense-1" }])

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/expenses?search=taxi&category=transporte&dateFilter=month&branchId=branch-1",
      ) as any,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual([{ id: "expense-1" }])
    expect(listExpensesWithPrismaMock).toHaveBeenCalledWith({}, {
      search: "taxi",
      category: "transporte",
      date: null,
      dateFilter: "month",
      dateFrom: null,
      dateTo: null,
      branchId: "branch-1",
    })
  })

  it("creates an expense through the adapter", async () => {
    createExpenseWithPrismaMock.mockResolvedValueOnce({ id: "expense-1" })

    const { POST } = await import("./route")
    const body = {
      date: "2026-04-24",
      description: "Taxi",
      amount: 10,
      category: "transporte",
      responsibleUserId: "user-1",
      branchId: "branch-1",
    }
    const response = await POST(createPostRequest(body) as any)

    expect(response.status).toBe(201)
    await expect(response.json()).resolves.toEqual({ id: "expense-1" })
    expect(createExpenseWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), body)
  })

  it("maps expense domain errors", async () => {
    createExpenseWithPrismaMock.mockRejectedValueOnce(
      new ExpenseDomainError("La sucursal es requerida", 400),
    )

    const { POST } = await import("./route")
    const response = await POST(createPostRequest({}) as any)

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: "La sucursal es requerida",
      details: undefined,
    })
  })
})
