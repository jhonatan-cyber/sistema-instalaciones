import { afterEach, describe, expect, it, vi } from "vitest";
import jsPDF from "jspdf";
import { generatePurchasePDF } from "./pdf-generator";
import type { Purchase } from "./types";

const { save } = vi.hoisted(() => ({ save: vi.fn() }));
vi.mock("jspdf", async (importOriginal) => {
  const actual = await importOriginal<typeof import("jspdf")>();
  return {
    ...actual,
    default: class extends actual.default {
      constructor() {
        super();
        this.save = save;
      }
    },
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("purchase PDF", () => {
  it("generates and saves a purchase with its supplier and items", async () => {
    vi.stubGlobal(
      "Image",
      class {
        onload: ((event: Event) => void) | null = null;
        onerror: ((event: Event) => void) | null = null;

        set src(_value: string) {
          queueMicrotask(() => this.onerror?.(new Event("error")));
        }
      },
    );

    let document = "";
    save.mockImplementation(function (this: jsPDF) {
      document = this.output();
      return this;
    });
    const purchase: Purchase = {
      id: "purchase-test",
      date: "2026-12-11",
      supplierId: "supplier-test",
      supplier: {
        id: "supplier-test",
        name: "Proveedor de Prueba",
        phone: "70000000",
        totalPurchases: 0,
        active: true,
        createdAt: new Date("2026-12-11T00:00:00.000Z"),
      },
      buyerUserId: "buyer-test",
      branchId: "branch-test",
      branch: {
        id: "branch-test",
        name: "Sucursal Centro",
        type: "store",
        active: true,
        createdAt: new Date("2026-12-11T00:00:00.000Z"),
      },
      items: [
        {
          id: "purchase-item-test",
          purchaseId: "purchase-test",
          productId: "product-test",
          productName: "Camara IP",
          quantity: 2,
          price: 125,
          subtotal: 250,
        },
      ],
      subtotal: 250,
      tax: 0,
      total: 250,
      paymentMethod: "Transferencia",
      status: "RECIBIDA",
      createdAt: new Date("2026-12-11T00:00:00.000Z"),
    };

    await expect(generatePurchasePDF(purchase)).resolves.toBeUndefined();

    expect(save).toHaveBeenCalledWith("Compra-purchase-test.pdf");
    expect(document).toContain("%PDF-");
    expect(document).toContain("Proveedor de Prueba");
    expect(document).toContain("Camara IP");
  });
});
