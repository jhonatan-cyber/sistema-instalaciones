import { beforeEach, describe, expect, it, vi } from "vitest"
import { ExpenseDomainError } from "@/modules/expenses/domain/errors"

const getExpenseWithPrismaMock = vi.fn()
const updateExpenseWithPrismaMock = vi.fn()
const deleteExpenseWithPrismaMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/modules/expenses/interface/api/get-expense", () => ({
  getExpenseWithPrisma: getExpenseWithPrismaMock,
}))

vi.mock("@/modules/expenses/interface/api/update-expense", () => ({
  updateExpenseWithPrisma: updateExpenseWithPrismaMock,
}))

vi.mock("@/modules/expenses/interface/api/delete-expense", () => ({
  deleteExpenseWithPrisma: deleteExpenseWithPrismaMock,
}))

function createPutRequest(body: unknown) {
  return new Request("http://localhost/api/expenses/expense-1", {
    method: "PUT",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  })
}

describe("/api/expenses/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("gets an expense through the adapter", async () => {
    getExpenseWithPrismaMock.mockResolvedValueOnce({ id: "expense-1" })

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/expenses/expense-1") as any, {
      params: Promise.resolve({ id: "expense-1" }),
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ id: "expense-1" })
  })

  it("updates an expense through the adapter", async () => {
    updateExpenseWithPrismaMock.mockResolvedValueOnce({ id: "expense-1" })

    const { PUT } = await import("./route")
    const body = {
      date: "2026-04-24",
      description: "Taxi",
      amount: 10,
      category: "transporte",
      responsibleUserId: "user-1",
      branchId: "branch-1",
    }
    const response = await PUT(createPutRequest(body) as any, {
      params: Promise.resolve({ id: "expense-1" }),
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ id: "expense-1" })
  })

  it("deletes an expense through the adapter", async () => {
    deleteExpenseWithPrismaMock.mockResolvedValueOnce({ success: true })

    const { DELETE } = await import("./route")
    const response = await DELETE(
      new Request("http://localhost/api/expenses/expense-1", {
        method: "DELETE",
      }) as any,
      {
      params: Promise.resolve({ id: "expense-1" }),
    },
    );

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ success: true })
  });

  it("maps expense domain errors", async () => {
    getExpenseWithPrismaMock.mockRejectedValueOnce(
      new ExpenseDomainError("Gasto no encontrado", 404),
    )

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/expenses/expense-1") as any, {
      params: Promise.resolve({ id: "expense-1" }),
    })

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({
      error: "Gasto no encontrado",
      details: undefined,
    })
  })
});

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
