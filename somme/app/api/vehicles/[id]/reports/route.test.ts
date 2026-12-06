import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const getVehicleReportsWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/vehicles/interface/api/vehicles", () => ({
  getVehicleReportsWithPrisma: getVehicleReportsWithPrismaMock,
}))

describe("/api/vehicles/[id]/reports", () => {
  it("delegates vehicle reports to the vehicles module", async () => {
    getVehicleReportsWithPrismaMock.mockResolvedValueOnce({ supplies: [], withdrawals: [] })

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/vehicles/vehicle-1/reports") as unknown as NextRequest,
      { params: Promise.resolve({ id: "vehicle-1" }) },
    )

    expect(response.status).toBe(200)
    expect(getVehicleReportsWithPrismaMock).toHaveBeenCalledWith("vehicle-1")
  })
})
