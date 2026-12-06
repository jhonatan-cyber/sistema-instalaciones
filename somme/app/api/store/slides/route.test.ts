import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const listPublicAssetsWithStorageMock = vi.fn()

vi.mock("@/modules/uploads/interface/api/uploads", () => ({
  listPublicAssetsWithStorage: listPublicAssetsWithStorageMock,
}))

describe("/api/store/slides", () => {
  it("delegates slide listing to uploads module", async () => {
    listPublicAssetsWithStorageMock.mockResolvedValueOnce([
      { name: "slide-1.jpg", path: "/img/slide/slide-1.jpg" },
    ])
    const { GET } = await import("./route")
    const response = await GET({
      nextUrl: new URL("https://somme.test/api/store/slides"),
    } as NextRequest)
    expect(response.status).toBe(200)
    expect(listPublicAssetsWithStorageMock).toHaveBeenCalledWith("slides")
  })
})
