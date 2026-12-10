import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const saveInstallationWarrantyWithStorageMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/uploads/interface/api/uploads", () => ({
  saveInstallationWarrantyWithStorage: saveInstallationWarrantyWithStorageMock,
}))

describe("/api/uploads/installation-warranty", () => {
  it("delegates installation warranty uploads to the uploads module", async () => {
    saveInstallationWarrantyWithStorageMock.mockResolvedValueOnce({
      publicPath: "/img/warranties/a.png",
      filename: "a.png",
    })
    const form = new FormData()
    form.set("file", new File(["a"], "a.png", { type: "image/png" }))
    form.set("clientName", "Cliente")
    form.set("installationId", "inst-1")
    form.set("type", "photo")
    const { POST } = await import("./route")
    const response = await POST({
      formData: vi.fn(async () => form),
    } as unknown as NextRequest)
    expect(response.status).toBe(200)
    expect(saveInstallationWarrantyWithStorageMock).toHaveBeenCalled()
  })
})
