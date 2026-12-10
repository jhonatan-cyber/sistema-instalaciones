import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const {
  uploadR2ObjectMock,
  getR2PublicUrlMock,
  isR2StorageEnabledMock,
  mkdirMock,
  writeFileMock,
  unlinkMock,
} =
  vi.hoisted(() => ({
    uploadR2ObjectMock: vi.fn(),
    getR2PublicUrlMock: vi.fn(),
    isR2StorageEnabledMock: vi.fn(),
    mkdirMock: vi.fn(),
    writeFileMock: vi.fn(),
    unlinkMock: vi.fn(),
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
      unlink: unlinkMock,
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

  it("saves public image uploads in the public img directory even when R2 is enabled", async () => {
    const saved = await saveUploadBuffer({
      buffer: Buffer.from("webp"),
      bucket: "products",
      extension: "webp",
      filename: "item.webp",
    })

    expect(uploadR2ObjectMock).not.toHaveBeenCalled()
    expect(writeFileMock).toHaveBeenCalledWith(
      expect.stringMatching(/public[\\/]img[\\/]products[\\/]item\.webp/),
      Buffer.from("webp"),
    )
    expect(saved).toEqual({
      filename: "item.webp",
      filePath: expect.stringMatching(/public[\\/]img[\\/]products[\\/]item\.webp/),
      publicPath: "/img/products/item.webp",
    })
  })

  it("serves local product images from the public img directory", async () => {
    isR2StorageEnabledMock.mockReturnValue(false)

    const saved = await saveUploadBuffer({
      buffer: Buffer.from("webp"),
      bucket: "products",
      extension: "webp",
      filename: "item.webp",
    })

    expect(writeFileMock).toHaveBeenCalledWith(
      expect.stringMatching(/public[\\/]img[\\/]products[\\/]item\.webp/),
      Buffer.from("webp"),
    )
    expect(saved.publicPath).toBe("/img/products/item.webp")
  })

  it("keeps warranty files in local storage when public images use R2", async () => {
    isR2StorageEnabledMock.mockReturnValue(false)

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

  it("deletes public images from the shared local img directory when R2 is enabled", async () => {
    unlinkMock.mockResolvedValueOnce(undefined)

    await expect(deleteStoredUpload("ads", "banner.webp")).resolves.toBe(true)
    expect(unlinkMock).toHaveBeenCalledWith(expect.stringMatching(/public[\\/]img[\\/]ads[\\/]banner\.webp/))
    expect(uploadR2ObjectMock).not.toHaveBeenCalled()
  })
})
