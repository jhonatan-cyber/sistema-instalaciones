import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const checkDatabaseHealthWithPrismaMock = vi.fn()
const requirePermissionMock = vi.fn()

vi.mock("@/modules/system-ops/interface/api/system-ops", () => ({
  checkDatabaseHealthWithPrisma: checkDatabaseHealthWithPrismaMock,
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (r: unknown) => r instanceof Error && "status" in r,
}))

describe("/api/setup/migrate", () => {
  it("delegates migration readiness checks to the system ops module", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    checkDatabaseHealthWithPrismaMock.mockResolvedValueOnce({
      success: true,
      tables: 10,
      users: 1,
      message: "ok",
    })
    const { POST } = await import("./route")
    const response = await POST(new Request("http://localhost/api/setup/migrate", { method: "POST" }) as unknown as NextRequest)
    expect(response.status).toBe(200)
    expect(checkDatabaseHealthWithPrismaMock).toHaveBeenCalled()
  })
})
