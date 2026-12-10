import { describe, expect, it } from "vitest";
import { presentPurchase } from "./purchase-response";

const basePurchase = {
  id: "purchase-1",
  total: 100,
  items: [
    {
      productId: "product-1",
      product: { id: "product-1", name: "Producto Catalogo" },
      productCatalog: null,
      quantity: 2,
      price: 50,
      subtotal: 100,
    },
  ],
};

describe("presentPurchase", () => {
  it("resuelve el nombre del producto cuando la linea no tiene snapshot", () => {
    const result = presentPurchase({
      ...basePurchase,
      items: [{ ...basePurchase.items[0], productName: null }],
    });

    expect(result.items[0].productName).toBe("Producto Catalogo");
    expect(result.items[0].product?.name).toBe("Producto Catalogo");
  });

  it("impone el nombre congelado aunque el producto haya sido renombrado", () => {
    const result = presentPurchase({
      ...basePurchase,
      items: [
        {
          ...basePurchase.items[0],
          productName: "Nombre Al Momento De La Compra",
          product: { id: "product-1", name: "Nombre Renombrado" },
        },
      ],
    });

    // Dialogos y exports leen `item.product.name`, asi que el objeto producto
    // tambien debe llevar el nombre congelado.
    expect(result.items[0].productName).toBe("Nombre Al Momento De La Compra");
    expect(result.items[0].product?.name).toBe(
      "Nombre Al Momento De La Compra",
    );
  });

  it("usa el nombre congelado por encima del nombre vigente del catálogo", () => {
    const result = presentPurchase({
      ...basePurchase,
      items: [
        {
          ...basePurchase.items[0],
          productName: "Nombre Antiguo",
          product: { id: "product-1", name: "Nombre Del Producto" },
          productCatalog: {
            id: "catalog-1",
            name: "Nombre Nuevo Del Catalogo",
          },
        },
      ],
    });

    expect(result.items[0].productName).toBe("Nombre Antiguo");
    expect(result.items[0].product?.name).toBe("Nombre Antiguo");
  });

  it("conserva el resto de los datos de la compra", () => {
    const result = presentPurchase(basePurchase);

    expect(result.id).toBe("purchase-1");
    expect(result.total).toBe(100);
    expect(result.items[0]).toMatchObject({
      productId: "product-1",
      quantity: 2,
      price: 50,
      subtotal: 100,
    });
  });
});
