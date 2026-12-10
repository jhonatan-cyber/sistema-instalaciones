import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { requirePermissionMock, listSuppliersMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  listSuppliersMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }))
vi.mock("@/modules/suppliers/interface/api/suppliers", () => ({ listSuppliers: listSuppliersMock }))

describe("GET /api/mobile/v1/suppliers", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockImplementation(async (_request, _module, action) =>
      action === "view" || action === "details"
        ? { userId: "user-1" }
        : new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 }),
    )
    listSuppliersMock.mockResolvedValue([
      {
        id: "supplier-1",
        name: "Proveedor",
        company: "Empresa",
        phone: "1234567",
        email: null,
        address: null,
        totalPurchases: 250,
        active: true,
        createdAt: "2026-12-01T00:00:00.000Z",
      },
    ])
  })

  it("returns supplier records and action permissions", async () => {
    const { GET } = await import("./route")
    const response = await GET(new Request("https://somme.test/api/mobile/v1/suppliers") as NextRequest)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.suppliers).toHaveLength(1)
    expect(body.permissions).toEqual({ create: false, edit: false, delete: false, details: true })
    expect(requirePermissionMock).toHaveBeenNthCalledWith(1, expect.any(Request), "suppliers", "view")
    expect(listSuppliersMock).toHaveBeenCalledWith({ search: undefined })
  })

  it("passes the search query to the supplier repository", async () => {
    const { GET } = await import("./route")
    await GET(new Request("https://somme.test/api/mobile/v1/suppliers?search=Acme") as NextRequest)

    expect(listSuppliersMock).toHaveBeenCalledWith({ search: "Acme" })
  })

  it("does not return supplier data without view permission", async () => {
    requirePermissionMock.mockResolvedValue(new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 }))
    const { GET } = await import("./route")
    const response = await GET(new Request("https://somme.test/api/mobile/v1/suppliers") as NextRequest)

    expect(response.status).toBe(403)
    expect(listSuppliersMock).not.toHaveBeenCalled()
  })
})