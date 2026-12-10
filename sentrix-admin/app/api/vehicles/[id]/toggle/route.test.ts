import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const toggleVehicleStatusWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/vehicles/interface/api/vehicles", () => ({
  toggleVehicleStatusWithPrisma: toggleVehicleStatusWithPrismaMock,
}))

describe("/api/vehicles/[id]/toggle", () => {
  it("delegates vehicle status changes to the vehicles module", async () => {
    toggleVehicleStatusWithPrismaMock.mockResolvedValueOnce({ id: "vehicle-1", activo: false })

    const { PATCH } = await import("./route")
    const response = await PATCH(
      new Request("http://localhost/api/vehicles/vehicle-1/toggle", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ active: false }),
      }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "vehicle-1" }) },
    )

    expect(response.status).toBe(200)
    expect(toggleVehicleStatusWithPrismaMock).toHaveBeenCalledWith("vehicle-1", false)
  })
})
