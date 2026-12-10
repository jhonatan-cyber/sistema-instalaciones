import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const exportUserDataWithPrismaMock = vi.fn()
const authMock = vi.fn()

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}))

vi.mock("@/modules/users/interface/api/users", () => ({
  exportUserDataWithPrisma: exportUserDataWithPrismaMock,
}))

describe("/api/users/export-data", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates export generation to the users module", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "user-1" } })
    exportUserDataWithPrismaMock.mockResolvedValueOnce({
      profile: {},
      security: {},
      data: {},
      exportInfo: {},
    })

    const { GET } = await import("./route")
    const request = new Request(
      "http://localhost/api/users/export-data",
    ) as unknown as NextRequest

    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(exportUserDataWithPrismaMock).toHaveBeenCalledWith("user-1")
  })
})
