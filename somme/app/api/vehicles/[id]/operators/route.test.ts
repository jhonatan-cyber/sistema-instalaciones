import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const updateVehicleOperatorsWithPrismaMock = vi.fn()

vi.mock("@/modules/vehicles/interface/api/vehicles", () => ({
  updateVehicleOperatorsWithPrisma: updateVehicleOperatorsWithPrismaMock,
}))

describe("/api/vehicles/[id]/operators", () => {
  it("delegates operator updates to the vehicles module", async () => {
    updateVehicleOperatorsWithPrismaMock.mockResolvedValueOnce({
      id: "vehicle-1",
      operators: [],
    });

    const { PUT } = await import("./route")
    const response = await PUT(
      new Request("http://localhost/api/vehicles/vehicle-1/operators", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ operatorIds: ["operator-1", "operator-2"] }),
      }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "vehicle-1" }) },
    )

    expect(response.status).toBe(200)
    expect(updateVehicleOperatorsWithPrismaMock).toHaveBeenCalledWith(
      "vehicle-1",
      ["operator-1", "operator-2"],
    );
  });
});

// This adapter test models an authorized caller; access denial is covered by security tests.
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn().mockResolvedValue({ userId: "test-admin" }),
  isPermissionError: (value: unknown) => value instanceof Response,
}));
