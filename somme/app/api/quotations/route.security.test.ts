import { beforeEach, describe, expect, it, vi } from "vitest"

const { requirePermissionMock, createQuotationWithPrismaMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  createQuotationWithPrismaMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/modules/quotations/interface/api/quotations", () => ({
  listQuotationsWithPrisma: vi.fn(),
  createQuotationWithPrisma: createQuotationWithPrismaMock,
}))
vi.mock("@/modules/quotations/interface/api/quotation-detail", () => ({
  getQuotationWithPrisma: vi.fn(),
  deleteQuotationWithPrisma: vi.fn(),
  updateQuotationStatusWithPrisma: vi.fn(),
}))
vi.mock("@/modules/quotations/interface/api/quotation-update", () => ({
  updateQuotationWithPrisma: vi.fn(),
}))

describe("POST /api/quotations permission boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1" })
    createQuotationWithPrismaMock.mockResolvedValue({ id: "quotation-1", sellerUserId: "user-1" })
  })

  it("requires quotations:create before persisting a quotation", async () => {
    requirePermissionMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 }),
    )
    const { POST } = await import("./route")
    const request = new Request("https://somme.test/api/quotations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sellerUserId: "spoofed-user" }),
    })

    const response = await POST(request as never)

    expect(response.status).toBe(403)
    expect(createQuotationWithPrismaMock).not.toHaveBeenCalled()
  })

  it("uses the authenticated user as seller instead of trusting the request body", async () => {
    const { POST } = await import("./route")
    const request = new Request("https://somme.test/api/quotations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sellerUserId: "spoofed-user", items: [] }),
    })

    const response = await POST(request as never)

    expect(response.status).toBe(201)
    expect(requirePermissionMock).toHaveBeenCalledWith(request, "quotations", "create")
    expect(createQuotationWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({ sellerUserId: "user-1" }),
    )
  })
})