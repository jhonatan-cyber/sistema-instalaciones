import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { requirePermissionMock, listBrandsMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  listBrandsMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }))
vi.mock("@/modules/brands/interface/api/brands", () => ({ listBrandsWithPrisma: listBrandsMock }))

describe("GET /api/mobile/v1/brands", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockImplementation(async (_request, _module, action) =>
      action === "view"
        ? { userId: "user-1" }
        : new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 }),
    )
    listBrandsMock.mockResolvedValue([
      { id: "brand-1", name: "Marca", logo: null, active: true, createdAt: "2026-12-01T00:00:00.000Z", _count: { products: 2 } },
    ])
  })

  it("returns brands and action permissions for the authenticated manager", async () => {
    const { GET } = await import("./route")
    const response = await GET(new Request("https://somme.test/api/mobile/v1/brands") as NextRequest)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.brands).toHaveLength(1)
    expect(body.brands[0]._count.products).toBe(2)
    expect(body.permissions).toEqual({
      create: false,
      edit: false,
      delete: false,
      activate: false,
      deactivate: false,
    })
    expect(requirePermissionMock).toHaveBeenNthCalledWith(1, expect.any(Request), "brands", "view")
    expect(listBrandsMock).toHaveBeenCalledOnce()
  })

  it("does not return brand data without view permission", async () => {
    requirePermissionMock.mockResolvedValue(new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 }))
    const { GET } = await import("./route")
    const response = await GET(new Request("https://somme.test/api/mobile/v1/brands") as NextRequest)

    expect(response.status).toBe(403)
    expect(listBrandsMock).not.toHaveBeenCalled()
  })
})