import { beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest, NextResponse } from "next/server"

const mocks = vi.hoisted(() => ({
  requirePermission: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: mocks.requirePermission,
  isPermissionError: (value: unknown) => value instanceof Response,
}))
vi.mock("@/lib/prisma", () => ({
  prisma: { auditEvent: { findMany: mocks.findMany, count: mocks.count } },
}))

beforeEach(() => {
  vi.clearAllMocks()
  mocks.requirePermission.mockResolvedValue({ userId: "admin" })
  mocks.findMany.mockResolvedValue([])
  mocks.count.mockResolvedValue(0)
})

describe("GET /api/audit/events", () => {
  it("returns paginated events without exposing audit snapshots or metadata", async () => {
    mocks.findMany.mockResolvedValueOnce([{
      id: "event-1",
      entityType: "product",
      entityId: "product-1",
      action: "updated",
      userId: "user-1",
      correlationId: "request-1",
      createdAt: new Date("2026-12-05T12:00:00.000Z"),
    }])
    mocks.count.mockResolvedValueOnce(125)
    const { GET } = await import("./route")

    const response = await GET(new NextRequest("http://localhost/api/audit/events?page=0&limit=500"))

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      data: [{ id: "event-1", entityType: "product", entityId: "product-1", action: "updated" }],
      pagination: { page: 1, limit: 100, total: 125, totalPages: 2 },
    })
    expect(mocks.requirePermission).toHaveBeenCalledWith(expect.anything(), "audit", "view")
    expect(mocks.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: "desc" },
      skip: 0,
      take: 100,
      select: {
        id: true,
        entityType: true,
        entityId: true,
        action: true,
        userId: true,
        correlationId: true,
        createdAt: true,
      },
    })
    expect(mocks.findMany.mock.calls[0][0].select).not.toHaveProperty("before")
    expect(mocks.findMany.mock.calls[0][0].select).not.toHaveProperty("after")
    expect(mocks.findMany.mock.calls[0][0].select).not.toHaveProperty("metadata")
  })

  it("returns permission failures without querying audit events", async () => {
    mocks.requirePermission.mockResolvedValueOnce(NextResponse.json({ error: "Forbidden" }, { status: 403 }))
    const { GET } = await import("./route")

    const response = await GET(new NextRequest("http://localhost/api/audit/events"))

    expect(response.status).toBe(403)
    expect(mocks.findMany).not.toHaveBeenCalled()
  })
})