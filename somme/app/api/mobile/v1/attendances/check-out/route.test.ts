import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { requirePermissionMock, checkOutAttendanceMock, loggerErrorMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  checkOutAttendanceMock: vi.fn(),
  loggerErrorMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("@/modules/attendances/interface/api/attendances", () => ({
  checkOutAttendanceWithPrisma: checkOutAttendanceMock,
}))

describe("POST /api/mobile/v1/attendances/check-out", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "staff" })
    checkOutAttendanceMock.mockResolvedValue({ id: "attendance-1", checkOut: "2026-12-02T17:00:00Z" })
  })

  it("uses the session user rather than a user id from the body", async () => {
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/attendances/check-out", {
        method: "POST",
        body: JSON.stringify({ userId: "attacker-user" }),
      }) as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(checkOutAttendanceMock).toHaveBeenCalledWith({ userId: "user-1" })
  })
})