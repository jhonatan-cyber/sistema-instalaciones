import { describe, expect, it } from "vitest";
import { presentQuotation } from "./quotation-presenter";

function baseQuotation(items: Array<Record<string, unknown>>) {
  return {
    id: "quotation-1",
    date: new Date("2026-04-24T10:00:00.000Z"),
    clientId: null,
    clientName: "Cliente",
    clientPhone: null,
    sellerUserId: "seller-1",
    seller: { firstName: "Ana", lastName: "Perez" },
    items,
    subtotal: 100,
    tax: 0,
    discount: 0,
    installationCost: 0,
    iva: 16,
    installationDetail: null,
    notes: null,
    total: 100,
    validUntil: new Date("2026-05-24T10:00:00.000Z"),
    status: "activa",
    convertedToSaleId: null,
    createdAt: new Date("2026-04-24T10:00:00.000Z"),
  } as Parameters<typeof presentQuotation>[0];
}

describe("presentQuotation", () => {
  it("usa el nombre congelado aunque el producto haya sido renombrado", () => {
    const result = presentQuotation(
      baseQuotation([
        {
          id: "item-1",
          productId: "p1",
          productCatalogId: "c1",
          productName: "Nombre Al Momento De Cotizar",
          product: { name: "Nombre Renombrado" },
          productCatalog: { name: "Nombre Nuevo Del Catalogo" },
          quantity: 2,
          price: 50,
          subtotal: 100,
        },
      ]),
    );

    expect(result.items[0].productName).toBe("Nombre Al Momento De Cotizar");
  });

  it("cae al nombre vigente cuando la linea no tiene snapshot", () => {
    const result = presentQuotation(
      baseQuotation([
        {
          id: "item-1",
          productId: "p1",
          productCatalogId: null,
          productName: null,
          product: { name: "Nombre Del Producto" },
          productCatalog: null,
          quantity: 1,
          price: 50,
          subtotal: 50,
        },
      ]),
    );

    expect(result.items[0].productName).toBe("Nombre Del Producto");
  });

  it("no altera precios ni subtotales de la cotizacion", () => {
    const result = presentQuotation(
      baseQuotation([
        {
          id: "item-1",
          productId: "p1",
          productCatalogId: null,
          productName: "Camara",
          product: { name: "Camara Renombrada" },
          productCatalog: null,
          quantity: 2,
          price: 50,
          subtotal: 100,
        },
      ]),
    );

    expect(result.items[0].price).toBe(50);
    expect(result.items[0].subtotal).toBe(100);
    expect(result.total).toBe(100);
  });
});
