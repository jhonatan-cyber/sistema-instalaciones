import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const resolveStoredUploadWithStorageMock = vi.fn()

vi.mock("@/modules/uploads/interface/api/uploads", () => ({
  resolveStoredUploadWithStorage: resolveStoredUploadWithStorageMock,
}))

vi.mock("node:fs", () => ({
  default: {
    existsSync: vi.fn(() => true),
    promises: {
      readFile: vi.fn(async () => Buffer.from("ok")),
    },
  },
}))

describe("/api/uploads/files/[...path]", () => {
  it("delegates stored file resolution to the uploads module", async () => {
    resolveStoredUploadWithStorageMock.mockResolvedValueOnce({
      filePath: "C:/tmp/file.png",
      contentType: "image/png",
    })
    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/uploads/files/products/a.png") as unknown as NextRequest,
      { params: Promise.resolve({ path: ["products", "a.png"] }) },
    )
    expect(response.status).toBe(200)
    expect(resolveStoredUploadWithStorageMock).toHaveBeenCalledWith(["products", "a.png"])
  })
})
