import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { AttendanceConflictError } from "@/modules/attendances/domain/attendance"

const { requirePermissionMock, checkInAttendanceMock, loggerErrorMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  checkInAttendanceMock: vi.fn(),
  loggerErrorMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("@/modules/attendances/interface/api/attendances", () => ({
  checkInAttendanceWithPrisma: checkInAttendanceMock,
}))

describe("POST /api/mobile/v1/attendances/check-in", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "staff" })
    checkInAttendanceMock.mockResolvedValue({ id: "attendance-1", checkIn: "2026-12-02T09:00:00Z" })
  })

  it("always registers attendance for the session user", async () => {
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/attendances/check-in", {
        method: "POST",
        body: JSON.stringify({ userId: "attacker-user", location: "Sucursal" }),
      }) as NextRequest,
    )

    expect(response.status).toBe(201)
    expect(checkInAttendanceMock).toHaveBeenCalledWith({ userId: "user-1", location: "Sucursal" })
  })

  it("returns conflict when a check-in already exists", async () => {
    checkInAttendanceMock.mockRejectedValueOnce(new AttendanceConflictError("Ya existe check-in"))
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/attendances/check-in", {
        method: "POST",
        body: "{}",
      }) as NextRequest,
    )

    expect(response.status).toBe(409)
  })
})