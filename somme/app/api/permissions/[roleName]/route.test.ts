import { beforeEach, describe, expect, it, vi } from "vitest"
import { DEFAULT_PERMISSIONS } from "@/modules/roles/domain/permissions"

const getRolePermissionsByNameMock = vi.fn()
const updateRolePermissionsByNameMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/roles/interface/api/roles", () => ({
  getRolePermissionsByName: getRolePermissionsByNameMock,
  updateRolePermissionsByName: updateRolePermissionsByNameMock,
}))

describe("/api/permissions/[roleName]", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates role permission reads to the roles module", async () => {
    getRolePermissionsByNameMock.mockResolvedValueOnce({
      name: "admin",
      permissions: ["users:view"],
    })

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/permissions/admin"), {
      params: Promise.resolve({ roleName: "admin" }),
    })

    expect(response.status).toBe(200)
    expect(getRolePermissionsByNameMock).toHaveBeenCalledWith("admin")
    expect(await response.json()).toMatchObject({ permissions: DEFAULT_PERMISSIONS.admin })
  })

  it("rejects updates to the administrator permission matrix", async () => {
    updateRolePermissionsByNameMock.mockResolvedValueOnce({
      role: { name: "admin", permissions: ["users:view", "inventory:view"] },
      synchronizedPermissions: ["inventory:view"],
    })

    const { PUT } = await import("./route")
    const response = await PUT(
      new Request("http://localhost/api/permissions/admin", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ permissions: ["users:view"] }),
      }),
      { params: Promise.resolve({ roleName: "admin" }) },
    )

    expect(response.status).toBe(403)
    expect(updateRolePermissionsByNameMock).not.toHaveBeenCalled()
  })

  it("delegates permission updates for regular roles", async () => {
    updateRolePermissionsByNameMock.mockResolvedValueOnce({
      role: { name: "vendedor", permissions: ["sales:view"] },
      synchronizedPermissions: [],
    })

    const { PUT } = await import("./route")
    const response = await PUT(
      new Request("http://localhost/api/permissions/vendedor", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ permissions: ["sales:view"] }),
      }),
      { params: Promise.resolve({ roleName: "vendedor" }) },
    )

    expect(response.status).toBe(200)
    expect(updateRolePermissionsByNameMock).toHaveBeenCalledWith("vendedor", ["sales:view"])
  })
})
