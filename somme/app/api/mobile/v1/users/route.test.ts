import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { requirePermissionMock, listUsersWithPrismaMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  listUsersWithPrismaMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }))
vi.mock("@/modules/users/interface/api/users", () => ({ listUsersWithPrisma: listUsersWithPrismaMock }))

describe("GET /api/mobile/v1/users", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockImplementation(async (_request, _module, action) =>
      action === "view" || action === "create"
        ? { userId: "admin-1" }
        : new Response("Forbidden", { status: 403 }),
    )
    listUsersWithPrismaMock.mockResolvedValue([{
      id: "user-1",
      ci: "1234567",
      firstName: "Ana",
      lastName: "Pérez",
      email: "ana@example.com",
      phone: "70000000",
      roleId: "role-1",
      role: "Vendedor",
      roleDetails: { id: "role-1", name: "Vendedor", description: null },
      branchId: "branch-1",
      branch: { id: "branch-1", name: "Central" },
      address: "Calle 1",
      image: "private-image-data",
      status: "active",
      createdAt: "2026-12-01T00:00:00.000Z",
      payrollSettings: { salaryType: "monthly", baseSalary: 1000 },
    }])
  })

  it("returns only mobile management fields and capabilities authorized by the ERP", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/users?search=Ana") as NextRequest,
    ) as Response

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      users: [{
        id: "user-1",
        ci: "1234567",
        firstName: "Ana",
        lastName: "Pérez",
        email: "ana@example.com",
        phone: "70000000",
        roleId: "role-1",
        role: "Vendedor",
        roleDetails: { id: "role-1", name: "Vendedor", description: null },
        branchId: "branch-1",
        branch: { id: "branch-1", name: "Central" },
        address: "Calle 1",
        status: "active",
        createdAt: "2026-12-01T00:00:00.000Z",
      }],
      permissions: { create: true, edit: false, delete: false },
    })
    expect(listUsersWithPrismaMock).toHaveBeenCalledWith("Ana")
  })

  it("does not return users without the users:view permission", async () => {
    requirePermissionMock.mockImplementation(async (_request, _module, action) =>
      action === "view" ? new Response("Forbidden", { status: 403 }) : { userId: "admin-1" },
    )
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/users") as NextRequest,
    ) as Response

    expect(response.status).toBe(403)
    expect(listUsersWithPrismaMock).not.toHaveBeenCalled()
  })
})