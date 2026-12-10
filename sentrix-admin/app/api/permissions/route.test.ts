import { beforeEach, describe, expect, it, vi } from "vitest"

const updateRolePermissionsByNameMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/roles/interface/api/roles", () => ({
  updateRolePermissionsByName: updateRolePermissionsByNameMock,
}))

describe("/api/permissions", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("rejects updates to the administrator permission matrix", async () => {
    const { POST } = await import("./route")
    const response = await POST(new Request("http://localhost/api/permissions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ roleName: " ADMINISTRADOR ", permissions: ["sales:view"] }),
    }))

    expect(response.status).toBe(403)
    expect(updateRolePermissionsByNameMock).not.toHaveBeenCalled()
  })
})