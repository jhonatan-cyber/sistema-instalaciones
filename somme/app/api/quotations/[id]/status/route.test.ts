import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const updateQuotationStatusWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/quotations/interface/api/quotation-detail", () => ({
  updateQuotationStatusWithPrisma: updateQuotationStatusWithPrismaMock,
}))

vi.mock("@/modules/quotations/domain/quotation", () => ({
  isQuotationDomainError: vi.fn(
    (error: unknown) =>
      !!error &&
      typeof error === "object" &&
      "name" in error &&
      error.name === "QuotationDomainError",
  ),
}))

describe("/api/quotations/[id]/status", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates status updates to the quotations module", async () => {
    updateQuotationStatusWithPrismaMock.mockResolvedValueOnce({
      id: "quotation-1",
      status: "convertida",
    })

    const { PUT } = await import("./route")
    const response = await PUT(
      new Request("http://localhost/api/quotations/quotation-1/status", {
        method: "PUT",
        body: JSON.stringify({ status: "convertida" }),
        headers: { "Content-Type": "application/json" },
      }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "quotation-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      id: "quotation-1",
      status: "convertida",
    })
    expect(updateQuotationStatusWithPrismaMock).toHaveBeenCalledWith(
      "quotation-1",
      "convertida",
    )
  })

  it("returns 400 when status is missing", async () => {
    const { PUT } = await import("./route")
    const response = await PUT(
      new Request("http://localhost/api/quotations/quotation-1/status", {
        method: "PUT",
        body: JSON.stringify({}),
        headers: { "Content-Type": "application/json" },
      }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "quotation-1" }) },
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: "El campo 'status' es requerido",
    })
    expect(updateQuotationStatusWithPrismaMock).not.toHaveBeenCalled()
  })
})
