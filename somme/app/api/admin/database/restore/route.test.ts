import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const restoreDatabaseWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/system-ops/interface/api/system-ops", () => ({
  restoreDatabaseWithPrisma: restoreDatabaseWithPrismaMock,
}))

describe("/api/admin/database/restore", () => {
  it("delegates restore execution to the system ops module", async () => {
    restoreDatabaseWithPrismaMock.mockResolvedValueOnce({
      restoredAt: "2026-04-25T00:00:00.000Z",
      fileName: "a.dump",
      size: 10,
    })
    const form = new FormData()
    form.set("backupFile", new File(["dump"], "a.dump"))
    form.set("confirmationText", "RESTORE_DATABASE")
    const { POST } = await import("./route")
    const response = await POST({
      formData: vi.fn(async () => form),
      headers: {
        get: vi.fn(() => null),
      },
    } as unknown as NextRequest)
    expect(response.status).toBe(200)
    expect(restoreDatabaseWithPrismaMock).toHaveBeenCalled()
  })
})
