import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { uploadR2ObjectMock, getR2PublicUrlMock, isR2StorageEnabledMock, mkdirMock, writeFileMock } =
  vi.hoisted(() => ({
    uploadR2ObjectMock: vi.fn(),
    getR2PublicUrlMock: vi.fn(),
    isR2StorageEnabledMock: vi.fn(),
    mkdirMock: vi.fn(),
    writeFileMock: vi.fn(),
  }))

vi.mock("@/lib/server/r2-storage", () => ({
  deleteR2Object: vi.fn(),
  getR2PublicUrl: getR2PublicUrlMock,
  isR2StorageEnabled: isR2StorageEnabledMock,
  uploadR2Object: uploadR2ObjectMock,
}))

vi.mock("node:fs", () => ({
  default: {
    promises: {
      mkdir: mkdirMock,
      writeFile: writeFileMock,
    },
  },
}))

import { deleteStoredUpload, saveUploadBuffer } from "./upload-storage"

describe("upload storage provider", () => {
  beforeEach(() => {
    vi.stubEnv("UPLOAD_STORAGE_PROVIDER", "r2")
    isR2StorageEnabledMock.mockReturnValue(true)
    getR2PublicUrlMock.mockImplementation((key: string) => `https://cdn.example.com/${key}`)
    uploadR2ObjectMock.mockResolvedValue(undefined)
    mkdirMock.mockResolvedValue(undefined)
    writeFileMock.mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it("saves public image uploads to R2 and returns the direct public URL", async () => {
    const saved = await saveUploadBuffer({
      buffer: Buffer.from("webp"),
      bucket: "products",
      extension: "webp",
      filename: "item.webp",
    })

    expect(uploadR2ObjectMock).toHaveBeenCalledWith({
      key: "products/item.webp",
      body: Buffer.from("webp"),
      contentType: "image/webp",
    })
    expect(saved).toEqual({
      filename: "item.webp",
      publicPath: "https://cdn.example.com/products/item.webp",
    })
    expect(writeFileMock).not.toHaveBeenCalled()
  })

  it("keeps warranty files in local storage when public images use R2", async () => {
    const saved = await saveUploadBuffer({
      buffer: Buffer.from("private-file"),
      bucket: "warranties",
      extension: "webp",
      filename: "warranty.webp",
    })

    expect(uploadR2ObjectMock).not.toHaveBeenCalled()
    expect(writeFileMock).toHaveBeenCalledWith(
      expect.stringContaining("warranty.webp"),
      Buffer.from("private-file"),
    )
    expect(saved.publicPath).toBe("/api/uploads/files/warranties/warranty.webp")
  })

  it("deletes R2 objects via the storage adapter", async () => {
    const { deleteR2Object } = await import("./r2-storage")
    vi.mocked(deleteR2Object).mockResolvedValueOnce(true)

    await expect(deleteStoredUpload("ads", "banner.webp")).resolves.toBe(true)
    expect(deleteR2Object).toHaveBeenCalledWith("ads/banner.webp")
  })
})
