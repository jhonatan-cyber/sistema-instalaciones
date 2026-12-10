import { beforeEach, describe, expect, it, vi } from "vitest"

const listExpenseCategoriesWithPrismaMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/expenses/interface/api/list-expense-categories", () => ({
  listExpenseCategoriesWithPrisma: listExpenseCategoriesWithPrismaMock,
}))

describe("/api/expenses/categories", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("lists expense categories through the adapter", async () => {
    listExpenseCategoriesWithPrismaMock.mockResolvedValueOnce(["transporte", "servicios"])

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/expenses/categories") as any)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual(["transporte", "servicios"])
    expect(listExpenseCategoriesWithPrismaMock).toHaveBeenCalledWith(expect.any(Object))
  })
})
