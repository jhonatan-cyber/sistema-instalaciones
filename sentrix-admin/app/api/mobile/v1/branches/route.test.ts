import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { authMock, requirePermissionMock, getBranchScopeMock, findManyMock } = vi.hoisted(() => ({
  authMock: vi.fn(),
  requirePermissionMock: vi.fn(),
  getBranchScopeMock: vi.fn(),
  findManyMock: vi.fn(),
}))

vi.mock("@/lib/auth", () => ({ auth: authMock }))
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/server/branch-access", () => ({
  BranchAccessError: class BranchAccessError extends Error {
    constructor(message: string, readonly statusCode: number) {
      super(message)
    }
  },
  getBranchScope: getBranchScopeMock,
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }))
vi.mock("@/lib/prisma", () => ({ prisma: { branch: { findMany: findManyMock } } }))

describe("GET /api/mobile/v1/branches?manage=true", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMock.mockResolvedValue({ user: { id: "user-1", role: "admin" } })
    getBranchScopeMock.mockResolvedValue({ isAdmin: true, branchId: null })
    requirePermissionMock.mockImplementation(async (_request, _module, action) =>
      action === "view" || action === "create" || action === "edit"
        ? { userId: "user-1" }
        : new Response("Forbidden", { status: 403 }),
    )
    findManyMock.mockResolvedValue([
      {
        id: "branch-1",
        name: "Central",
        address: "Calle 1",
        phone: "123",
        email: "central@example.com",
        type: "branch",
        active: false,
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
      },
    ])
  })

  it("returns inactive branches and per-action capabilities for management", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/branches?manage=true") as NextRequest,
    ) as Response

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      branches: [expect.objectContaining({ id: "branch-1", active: false, address: "Calle 1" })],
      permissions: { create: true, edit: true, delete: false },
    })
    expect(findManyMock).toHaveBeenCalledWith({ where: {}, orderBy: { name: "asc" } })
  })

  it("does not return branches without the view permission", async () => {
    requirePermissionMock.mockImplementation(async (_request, _module, action) =>
      action === "view" ? new Response("Forbidden", { status: 403 }) : { userId: "user-1" },
    )
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/branches?manage=true") as NextRequest,
    ) as Response

    expect(response.status).toBe(403)
    expect(findManyMock).not.toHaveBeenCalled()
  })

  it("restricts non-admin users to their assigned branch", async () => {
    getBranchScopeMock.mockResolvedValue({ isAdmin: false, branchId: "branch-7" })
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/branches?manage=true") as NextRequest,
    ) as Response

    expect(response.status).toBe(200)
    expect(findManyMock).toHaveBeenCalledWith({ where: { id: "branch-7" }, orderBy: { name: "asc" } })
  })
})