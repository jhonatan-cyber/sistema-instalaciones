import { beforeEach, describe, expect, it, vi } from "vitest"

const getAdaptiveDashboardWithPrismaMock = vi.fn()
const authMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/modules/reports/interface/api/get-adaptive-dashboard", () => ({
  getAdaptiveDashboardWithPrisma: getAdaptiveDashboardWithPrismaMock,
}))

describe("/api/dashboard/adaptive", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns empty object when modules are missing", async () => {
    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/dashboard/adaptive") as any)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({})
    expect(getAdaptiveDashboardWithPrismaMock).not.toHaveBeenCalled()
  })

  it("returns adaptive dashboard stats through the adapter", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    getAdaptiveDashboardWithPrismaMock.mockResolvedValueOnce({
      sales: { todayTotal: 100, todayCount: 2, monthTotal: 500, monthCount: 10 },
    })

    const { GET } = await import("./route")
    const request = new Request(
      "http://localhost/api/dashboard/adaptive?modules=sales,inventory",
    )
    const response = await GET(request as any)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      sales: { todayTotal: 100, todayCount: 2, monthTotal: 500, monthCount: 10 },
    })
    expect(getAdaptiveDashboardWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      modules: ["sales", "inventory"],
      userId: "user-1",
    })
  })
})
