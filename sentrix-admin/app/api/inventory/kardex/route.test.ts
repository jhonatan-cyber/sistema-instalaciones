import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requirePermissionMock = vi.fn()
const isPermissionErrorMock = vi.fn()
const getKardexMovementsMock = vi.fn()
const getLowStockAlertsMock = vi.fn()

vi.mock("@/lib/prisma", () => ({ prisma: {} }))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: isPermissionErrorMock,
}))

vi.mock("@/modules/inventory/interface/api/kardex", () => ({
  createKardexApi: () => ({
    getKardexMovements: getKardexMovementsMock,
    getLowStockAlerts: getLowStockAlertsMock,
  }),
}))

describe("GET /api/inventory/kardex", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1" })
    isPermissionErrorMock.mockReturnValue(false)
    getKardexMovementsMock.mockResolvedValue({ movements: [], total: 0 })
  })

  it("requires inventory view permission", async () => {
    const denied = Response.json({ error: "Sin permiso" }, { status: 403 })
    requirePermissionMock.mockResolvedValueOnce(denied)
    isPermissionErrorMock.mockReturnValueOnce(true)

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/inventory/kardex") as NextRequest)

    expect(response.status).toBe(403)
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "inventory", "view")
    expect(getKardexMovementsMock).not.toHaveBeenCalled()
  })

  it("normalizes and delegates movement filters", async () => {
    const { GET } = await import("./route")
    const response = await GET(new Request(
      "http://localhost/api/inventory/kardex?search=camara&branchId=branch-1&movementType=entrada&source=compra&startDate=2026-01-01&endDate=2026-01-31&page=0&limit=500",
    ) as NextRequest)

    expect(response.status).toBe(200)
    expect(getKardexMovementsMock).toHaveBeenCalledWith({
      search: "camara",
      productId: null,
      branchId: "branch-1",
      startDate: "2026-01-01",
      endDate: "2026-01-31",
      type: "entrada",
      source: "compra",
      page: 1,
      limit: 200,
    })
  })

  it("rejects invalid filters", async () => {
    const { GET } = await import("./route")
    const response = await GET(new Request(
      "http://localhost/api/inventory/kardex?movementType=desconocido",
    ) as NextRequest)

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ error: "Tipo de movimiento inválido" })
    expect(getKardexMovementsMock).not.toHaveBeenCalled()
  })
})
