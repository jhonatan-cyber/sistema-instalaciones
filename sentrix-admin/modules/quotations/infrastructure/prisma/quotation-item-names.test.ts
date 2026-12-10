import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: { product: { findMany: vi.fn() } },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { resolveQuotationItemNames } from "./quotation-item-names";

describe("resolveQuotationItemNames", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("respeta el nombre que envia el cliente", async () => {
    prismaMock.product.findMany.mockResolvedValue([
      {
        id: "p1",
        name: "Nombre Del Producto",
        catalogProduct: { name: "Nombre Del Catalogo" },
      },
    ]);

    const names = await resolveQuotationItemNames([
      { productId: "p1", productName: "Nombre Elegido En El Formulario" },
    ]);

    expect(names.get("p1")).toBe("Nombre Elegido En El Formulario");
  });

  it("resuelve el nombre del catalogo cuando el cliente no manda ninguno", async () => {
    prismaMock.product.findMany.mockResolvedValue([
      {
        id: "p1",
        name: "Nombre Del Producto",
        catalogProduct: { name: "Nombre Del Catalogo" },
      },
    ]);

    const names = await resolveQuotationItemNames([
      { productId: "p1", productName: null },
    ]);

    expect(names.get("p1")).toBe("Nombre Del Catalogo");
  });

  it("cae al nombre del producto cuando no hay catalogo", async () => {
    prismaMock.product.findMany.mockResolvedValue([
      { id: "p1", name: "Nombre Del Producto", catalogProduct: null },
    ]);

    const names = await resolveQuotationItemNames([
      { productId: "p1", productName: "  " },
    ]);

    expect(names.get("p1")).toBe("Nombre Del Producto");
  });

  it("devuelve null cuando el producto ya no existe", async () => {
    prismaMock.product.findMany.mockResolvedValue([]);

    const names = await resolveQuotationItemNames([
      { productId: "p1", productName: null },
    ]);

    expect(names.get("p1")).toBeNull();
  });

  it("no consulta la base si no hay lineas con producto", async () => {
    const names = await resolveQuotationItemNames([
      { productId: null, productName: "Linea Manual" },
    ]);

    expect(prismaMock.product.findMany).not.toHaveBeenCalled();
    expect(names.size).toBe(0);
  });

  it("deduplica productos repetidos en distintas lineas", async () => {
    prismaMock.product.findMany.mockResolvedValue([
      { id: "p1", name: "Camara", catalogProduct: null },
    ]);

    const names = await resolveQuotationItemNames([
      { productId: "p1", productName: null },
      { productId: "p1", productName: null },
    ]);

    expect(prismaMock.product.findMany).toHaveBeenCalledTimes(1);
    expect(names.get("p1")).toBe("Camara");
  });
});
