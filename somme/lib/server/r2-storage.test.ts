import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { sendMock } = vi.hoisted(() => ({
  sendMock: vi.fn(),
}))

vi.mock("@aws-sdk/client-s3", () => {
  class MockCommand {
    constructor(public input: Record<string, unknown>) {}
  }

  return {
    S3Client: class {
      send = sendMock
      constructor(_configuration: unknown) {}
    },
    DeleteObjectCommand: MockCommand,
    HeadObjectCommand: MockCommand,
    ListObjectsV2Command: MockCommand,
    PutObjectCommand: MockCommand,
  }
})

import { deleteR2Object, getR2PublicUrl, listR2Objects, uploadR2Object } from "./r2-storage"

describe("Cloudflare R2 storage", () => {
  beforeEach(() => {
    vi.stubEnv("UPLOAD_STORAGE_PROVIDER", "r2")
    vi.stubEnv("R2_ACCOUNT_ID", "account-123")
    vi.stubEnv("R2_ACCESS_KEY_ID", "access-key")
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "secret-key")
    vi.stubEnv("R2_BUCKET_NAME", "somme-images")
    vi.stubEnv("R2_PUBLIC_URL", "https://images.example.com/")
    sendMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("uploads objects with the bucket, content type, and immutable cache policy", async () => {
    sendMock.mockResolvedValueOnce({})

    await uploadR2Object({
      key: "products/item.webp",
      body: Buffer.from("image-data"),
      contentType: "image/webp",
    })

    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        input: expect.objectContaining({
          Bucket: "somme-images",
          Key: "products/item.webp",
          ContentType: "image/webp",
          CacheControl: "public, max-age=31536000, immutable",
        }),
      }),
    )
    expect(getR2PublicUrl("products/item one.webp")).toBe(
      "https://images.example.com/products/item%20one.webp",
    )
  })

  it("lists all objects across R2 pagination pages", async () => {
    sendMock
      .mockResolvedValueOnce({
        Contents: [{ Key: "products/first.webp" }],
        IsTruncated: true,
        NextContinuationToken: "next-page",
      })
      .mockResolvedValueOnce({
        Contents: [{ Key: "products/second.webp" }],
        IsTruncated: false,
      })

    await expect(listR2Objects("products/")).resolves.toEqual([
      "products/first.webp",
      "products/second.webp",
    ])
    expect(sendMock).toHaveBeenCalledTimes(2)
    expect(sendMock.mock.calls[1][0]).toMatchObject({
      input: { ContinuationToken: "next-page" },
    })
  })

  it("returns false when deleting an object that does not exist", async () => {
    sendMock.mockRejectedValueOnce({
      name: "NotFound",
      $metadata: { httpStatusCode: 404 },
    })

    await expect(deleteR2Object("ads/missing.webp")).resolves.toBe(false)
    expect(sendMock).toHaveBeenCalledTimes(1)
  })

  it("reports missing configuration instead of silently falling back", async () => {
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "")

    await expect(
      uploadR2Object({
        key: "products/item.webp",
        body: Buffer.from("image-data"),
        contentType: "image/webp",
      }),
    ).rejects.toThrow("R2_SECRET_ACCESS_KEY")
  })
})
