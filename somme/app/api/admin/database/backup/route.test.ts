import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const createDatabaseBackupWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/system-ops/interface/api/system-ops", () => ({
  createDatabaseBackupWithPrisma: createDatabaseBackupWithPrismaMock,
}))

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>()
  const streamModule = await import("node:stream")
  return {
    ...actual,
    default: {
      ...actual,
      createReadStream: vi.fn(() => streamModule.Readable.from(["ok"])),
    },
    createReadStream: vi.fn(() => streamModule.Readable.from(["ok"])),
  }
})

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>()
  return {
    ...actual,
    default: {
      ...actual,
      stat: vi.fn(async () => ({ size: 10 })),
    },
    stat: vi.fn(async () => ({ size: 10 })),
  }
})

vi.mock("node:stream", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:stream")>()
  return {
    ...actual,
    Readable: {
      ...actual.Readable,
      toWeb: vi.fn(() => new ReadableStream()),
    },
  }
})

describe("/api/admin/database/backup", () => {
  it("delegates backup creation to the system ops module", async () => {
    createDatabaseBackupWithPrismaMock.mockResolvedValueOnce({
      filePath: "C:/tmp/a.dump",
      fileName: "a.dump",
      size: 10,
    })
    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/admin/database/backup") as unknown as NextRequest)
    expect(response.status).toBe(200)
    expect(createDatabaseBackupWithPrismaMock).toHaveBeenCalled()
  })
})
