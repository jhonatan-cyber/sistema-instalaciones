import { beforeEach, describe, expect, it, vi } from "vitest"
import { SalesDomainError } from "@/modules/sales/domain/errors"

const updateSaleInstallationWithPrismaMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/modules/sales/interface/api/update-sale-installation", () => ({
  updateSaleInstallationWithPrisma: updateSaleInstallationWithPrismaMock,
}))

function createPatchRequest(body: unknown) {
  return new Request("http://localhost/api/sales/sale-1/installation", {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  })
}

describe("PATCH /api/sales/[id]/installation", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("updates installation status through the adapter", async () => {
    updateSaleInstallationWithPrismaMock.mockResolvedValueOnce({
      id: "sale-1",
      installationStatus: "finalizada",
    })

    const { PATCH } = await import("./route")
    const response = await PATCH(createPatchRequest({ status: "finalizada" }) as any, {
      params: Promise.resolve({ id: "sale-1" }),
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      id: "sale-1",
      installationStatus: "finalizada",
    })
    expect(updateSaleInstallationWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      {
        saleId: "sale-1",
        status: "finalizada",
      },
    )
  })

  it("maps installation domain errors", async () => {
    updateSaleInstallationWithPrismaMock.mockRejectedValueOnce(
      new SalesDomainError("Estado de instalación inválido"),
    )

    const { PATCH } = await import("./route")
    const response = await PATCH(createPatchRequest({ status: "bad" }) as any, {
      params: Promise.resolve({ id: "sale-1" }),
    })

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: "Estado de instalación inválido",
    })
  })
})

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
