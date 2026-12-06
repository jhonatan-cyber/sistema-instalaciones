import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const checkInAttendanceWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "admin-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/attendances/interface/api/attendances", () => ({
  checkInAttendanceWithPrisma: checkInAttendanceWithPrismaMock,
}))

vi.mock("@/modules/attendances/domain/attendance", () => ({
  AttendanceConflictError: class AttendanceConflictError extends Error {},
  AttendanceValidationError: class AttendanceValidationError extends Error {},
  isAttendanceUserNotFoundError: vi.fn(() => false),
}))

describe("/api/attendances/check-in", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates check-in to the attendances module", async () => {
    checkInAttendanceWithPrismaMock.mockResolvedValueOnce({
      id: "attendance-1",
      userId: "user-1",
    })

    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/attendances/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: "user-1", location: "Sucursal" }),
      }) as unknown as NextRequest,
    )

    expect(response.status).toBe(201)
    await expect(response.json()).resolves.toEqual({
      id: "attendance-1",
      userId: "user-1",
    })
    expect(checkInAttendanceWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-1",
      location: "Sucursal",
    })
  })
})
