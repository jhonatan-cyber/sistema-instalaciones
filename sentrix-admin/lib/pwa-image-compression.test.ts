import { beforeEach, describe, expect, it, vi } from "vitest"
import { compressPWAImage } from "./pwa-image-compression"

const mocks = vi.hoisted(() => ({
  compressImageLazy: vi.fn(),
  loggerError: vi.fn(),
}))

vi.mock("@/lib/lazy-image-compression", () => ({
  compressImageLazy: mocks.compressImageLazy,
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: mocks.loggerError } }))

describe("compressPWAImage", () => {
  beforeEach(() => vi.clearAllMocks())

  it("returns the original file when image optimization is disabled", async () => {
    const file = new File(["original"], "camera.jpg", { type: "image/jpeg" })
    const recordStats = vi.fn()

    await expect(compressPWAImage(file, false, recordStats)).resolves.toBe(file)
    expect(mocks.compressImageLazy).not.toHaveBeenCalled()
    expect(recordStats).not.toHaveBeenCalled()
  })

  it("records the size ratio and returns the compressed WebP file", async () => {
    const file = new File(["original image payload"], "camera.jpg", {
      type: "image/jpeg",
    })
    const compressedFile = new File(["small"], "camera.webp", {
      type: "image/webp",
    })
    const recordStats = vi.fn()
    mocks.compressImageLazy.mockResolvedValue(compressedFile)

    await expect(compressPWAImage(file, true, recordStats)).resolves.toBe(
      compressedFile,
    )
    expect(mocks.compressImageLazy).toHaveBeenCalledWith(
      file,
      expect.objectContaining({ fileType: "image/webp", maxSizeMB: 1 }),
    )
    expect(recordStats).toHaveBeenCalledWith(
      "camera.jpg",
      expect.objectContaining({
        originalSize: file.size,
        compressedSize: compressedFile.size,
        method: "WebP",
        success: true,
      }),
    )
  })

  it("returns the original file and logs a compression failure", async () => {
    const file = new File(["original"], "camera.jpg", { type: "image/jpeg" })
    mocks.compressImageLazy.mockRejectedValue(new Error("worker unavailable"))

    await expect(compressPWAImage(file, true, vi.fn())).resolves.toBe(file)
    expect(mocks.loggerError).toHaveBeenCalledOnce()
  })
})