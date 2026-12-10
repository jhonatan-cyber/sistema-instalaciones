import { describe, expect, it } from "vitest";
import { presentSale } from "./sale-response";

const baseSale = {
  id: "sale-1",
  total: 100,
  branch: { id: "branch-1", name: "Sucursal Centro" },
  seller: { id: "seller-1", firstName: "Juan", lastName: "Pérez" },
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

describe("presentSale", () => {
  it("expone branchName a partir del objeto branch", () => {
    const result = presentSale(baseSale);
    expect(result.branchName).toBe("Sucursal Centro");
  });

  it("devuelve null en branchName cuando la venta no tiene sucursal", () => {
    const result = presentSale({ ...baseSale, branch: null });
    expect(result.branchName).toBeNull();
  });

  it("expone sellerName con el nombre y apellido del vendedor", () => {
    const result = presentSale(baseSale);
    expect(result.sellerName).toBe("Juan Pérez");
  });

  it("devuelve null en sellerName cuando la venta no tiene vendedor", () => {
    const result = presentSale({ ...baseSale, seller: null });
    expect(result.sellerName).toBeNull();
  });

  it("conserva los datos originales y resuelve el nombre del producto", () => {
    const result = presentSale(baseSale);
    expect(result.id).toBe("sale-1");
    expect(result.total).toBe(100);
    expect(result.items[0]).toMatchObject({
      productId: "product-1",
      quantity: 2,
      productName: "Producto Catalogo",
    });
  });

  it("impone el nombre congelado cuando el producto fue renombrado", () => {
    const sale = {
      ...baseSale,
      items: [
        {
          ...baseSale.items[0],
          productName: "Nombre Al Momento De La Venta",
          product: { id: "product-1", name: "Nombre Renombrado" },
        },
      ],
    };

    const result = presentSale(sale);

    // Dialogos, PDFs y exports leen `item.product.name`, asi que el objeto
    // producto tambien debe llevar el nombre congelado.
    expect(result.items[0].productName).toBe("Nombre Al Momento De La Venta");
    expect(result.items[0].product?.name).toBe("Nombre Al Momento De La Venta");
  });

  it("mantiene el nombre vigente cuando la linea no tiene snapshot", () => {
    const sale = {
      ...baseSale,
      items: [{ ...baseSale.items[0], productName: null }],
    };

    const result = presentSale(sale);

    expect(result.items[0].productName).toBe("Producto Catalogo");
    expect(result.items[0].product?.name).toBe("Producto Catalogo");
  });
});
