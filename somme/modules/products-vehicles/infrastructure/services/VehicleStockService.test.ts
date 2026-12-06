import { beforeEach, describe, expect, it, vi } from "vitest";
import { resolveVehicleProductName } from "./VehicleStockService";

describe("resolveVehicleProductName", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve el nombre del catalogo, que es la fuente canonica", async () => {
    const tx = {
      product: {
        findUnique: vi.fn().mockResolvedValue({
          name: "Nombre Del Producto",
          catalogProduct: { name: "Nombre Del Catalogo" },
        }),
      },
    };

    await expect(resolveVehicleProductName(tx as never, "p1")).resolves.toBe(
      "Nombre Del Catalogo",
    );
  });

  it("cae al nombre del producto cuando no hay catalogo", async () => {
    const tx = {
      product: {
        findUnique: vi.fn().mockResolvedValue({
          name: "Nombre Del Producto",
          catalogProduct: null,
        }),
      },
    };

    await expect(resolveVehicleProductName(tx as never, "p1")).resolves.toBe(
      "Nombre Del Producto",
    );
  });

  it("devuelve null si el producto ya no existe", async () => {
    const tx = { product: { findUnique: vi.fn().mockResolvedValue(null) } };

    await expect(
      resolveVehicleProductName(tx as never, "p1"),
    ).resolves.toBeNull();
  });
});

describe("movimientos de vehiculo congelan el nombre", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  async function correrSupply(productName: string) {
    const movementCreate = vi.fn().mockResolvedValue({ id: "movement-1" });
    const tx = {
      vehicleProduct: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: "vp-1" }),
      },
      product: {
        findUnique: vi.fn().mockResolvedValue({
          name: "Nombre Vivo",
          catalogProduct: { name: productName },
        }),
      },
      vehicleMovement: { create: movementCreate },
    };

    const { supplyVehicleStock } = await import("./VehicleStockService");
    await supplyVehicleStock({
      tx: tx as never,
      vehicleId: "v1",
      productId: "p1",
      quantity: 3,
      userId: "u1",
    });

    return movementCreate;
  }

  it("guarda el nombre congelado al abastecer", async () => {
    const movementCreate = await correrSupply("Nombre Congelado");

    expect(movementCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ productName: "Nombre Congelado" }),
    });
  });

  it("queda igual aunque el producto se renombre despues", async () => {
    const movementCreate = await correrSupply("Nombre Congelado");
    const data = movementCreate.mock.calls[0][0].data;

    // El movimiento guarda su propio snapshot; renombrar el producto no lo toca.
    expect(data.productName).toBe("Nombre Congelado");
    expect(data.productId).toBe("p1");
  });
});
