import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const checkOutAttendanceWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "admin-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/attendances/interface/api/attendances", () => ({
  checkOutAttendanceWithPrisma: checkOutAttendanceWithPrismaMock,
}))

vi.mock("@/modules/attendances/domain/attendance", () => ({
  AttendanceConflictError: class AttendanceConflictError extends Error {},
  AttendanceNotFoundError: class AttendanceNotFoundError extends Error {},
  AttendanceValidationError: class AttendanceValidationError extends Error {},
  isAttendanceUserNotFoundError: vi.fn(() => false),
}))

describe("/api/attendances/check-out", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates check-out to the attendances module", async () => {
    checkOutAttendanceWithPrismaMock.mockResolvedValueOnce({
      id: "attendance-1",
      checkOut: "2026-04-25T12:00:00.000Z",
    })

    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/attendances/check-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: "user-1" }),
      }) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      id: "attendance-1",
      checkOut: "2026-04-25T12:00:00.000Z",
    })
    expect(checkOutAttendanceWithPrismaMock).toHaveBeenCalledWith({
      userId: "user-1",
    })
  })
})
