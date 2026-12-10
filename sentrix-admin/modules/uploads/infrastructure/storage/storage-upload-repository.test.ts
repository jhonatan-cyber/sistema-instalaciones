import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  mkdirMock,
  readdirMock,
  getUploadsRootMock,
  isR2StorageEnabledMock,
  listR2ObjectsMock,
} = vi.hoisted(() => ({
  mkdirMock: vi.fn(),
  readdirMock: vi.fn(),
  getUploadsRootMock: vi.fn(),
  isR2StorageEnabledMock: vi.fn(),
  listR2ObjectsMock: vi.fn(),
}))

vi.mock("node:fs", () => ({
  default: {
    promises: {
      mkdir: mkdirMock,
      readdir: readdirMock,
    },
  },
}))

vi.mock("@/lib/server/upload-storage", () => ({
  getUploadsRoot: getUploadsRootMock,
  resolveStoredUploadPath: vi.fn(),
  saveOptimizedImage: vi.fn(),
  saveOptimizedProductImage: vi.fn(),
}))

vi.mock("@/lib/server/r2-storage", () => ({
  getR2PublicUrl: vi.fn((key: string) => `https://images.example.com/${key}`),
  isR2StorageEnabled: isR2StorageEnabledMock,
  listR2Objects: listR2ObjectsMock,
}))

import { StorageUploadRepository } from "./storage-upload-repository"

describe("StorageUploadRepository", () => {
  beforeEach(() => {
    mkdirMock.mockResolvedValue(undefined)
    readdirMock.mockResolvedValue([{ name: "item.webp", isFile: () => true }])
    getUploadsRootMock.mockReturnValue({ root: "C:/project/public/img", isPublicDir: true })
    isR2StorageEnabledMock.mockReturnValue(true)
    listR2ObjectsMock.mockResolvedValue(["products/remote.webp"])
  })

  it("lists public image assets from the shared local img directory", async () => {
    const repository = new StorageUploadRepository()

    await expect(repository.listPublicAssets("products")).resolves.toEqual([
      { name: "item.webp", path: "/img/products/item.webp" },
    ])
    expect(listR2ObjectsMock).not.toHaveBeenCalled()
  })
})