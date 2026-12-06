import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { requirePermissionMock, toggleBrandMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  toggleBrandMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }))
vi.mock("@/modules/brands/interface/api/brands", () => ({ toggleBrandWithPrisma: toggleBrandMock }))
vi.mock("@/modules/storefront-products/infrastructure/services/StorefrontSyncService", () => ({
  notifyStorefrontSync: vi.fn(),
}))

describe("PATCH /api/brands/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1" })
    toggleBrandMock.mockImplementation(async (id: string, active: boolean) => ({ id, active }))
  })

  it("requires activate or deactivate permission based on the requested state", async () => {
    const { PATCH } = await import("./route")
    for (const active of [true, false]) {
      const response = await PATCH(
        new Request("https://somme.test/api/brands/brand-1", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active }),
        }) as NextRequest,
        { params: Promise.resolve({ id: "brand-1" }) },
      )

      expect(response.status).toBe(200)
      expect((await response.json()).active).toBe(active)
      expect(requirePermissionMock).toHaveBeenLastCalledWith(expect.any(Request), "brands", active ? "activate" : "deactivate")
    }
    expect(toggleBrandMock).toHaveBeenNthCalledWith(1, "brand-1", true)
    expect(toggleBrandMock).toHaveBeenNthCalledWith(2, "brand-1", false)
  })

  it("does not toggle the brand without the required action permission", async () => {
    requirePermissionMock.mockResolvedValue(new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 }))
    const { PATCH } = await import("./route")
    const response = await PATCH(
      new Request("https://somme.test/api/brands/brand-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: false }),
      }) as NextRequest,
      { params: Promise.resolve({ id: "brand-1" }) },
    )

    expect(response.status).toBe(403)
    expect(toggleBrandMock).not.toHaveBeenCalled()
  })
})