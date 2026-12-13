import { describe, expect, it } from "vitest";
import { serializeProductVehicle } from "./product-vehicle-mapper";
import type { VehicleProductWithIncludes } from "./product-vehicle-mapper";

const createdAt = new Date("2026-12-01T10:00:00.000Z");

describe("serializeProductVehicle", () => {
  it("maps product, vehicle and audit data into the response contract", () => {
    const assignment = {
      id: "assignment-1",
      vehicleId: "vehicle-1",
      productId: "product-1",
      stock: 3,
      createdBy: null,
      updatedBy: "user-2",
      createdAt,
      updatedAt: createdAt,
      product: {
        id: "product-1",
        name: "Camera HD",
        code: "CAM-1",
        description: null,
        photo: null,
        unit: "unidad",
        brandText: null,
        stock: 10,
        brand: { id: "brand-1", name: "Sentrix" },
        category: { id: "category-1", name: "CCTV" },
      },
      vehicle: {
        id: "vehicle-1",
        marca: "Toyota",
        modelo: "Hilux",
        placa: "123ABC",
      },
      creator: { id: "user-1", firstName: "Ada", lastName: "Lovelace" },
      updater: { id: "user-2", firstName: "Grace", lastName: "Hopper" },
    } as unknown as VehicleProductWithIncludes;

    expect(serializeProductVehicle(assignment)).toEqual({
      id: "assignment-1",
      vehicleId: "vehicle-1",
      productId: "product-1",
      stock: 3,
      createdAt: createdAt.toISOString(),
      updatedAt: createdAt.toISOString(),
      createdBy: undefined,
      updatedBy: "user-2",
      product: {
        id: "product-1",
        name: "Camera HD",
        code: "CAM-1",
        description: null,
        photo: null,
        unit: "unidad",
        brand: "Sentrix",
        stock: 10,
        category: { id: "category-1", name: "CCTV" },
      },
      vehicle: { id: "vehicle-1", name: "Toyota Hilux", plate: "123ABC" },
      creator: { id: "user-1", name: "Ada Lovelace" },
      updater: { id: "user-2", name: "Grace Hopper" },
    });
  });

  it("returns null for a missing assignment", () => {
    expect(serializeProductVehicle(null)).toBeNull();
  });
});
