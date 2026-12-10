import { describe, expect, it } from "vitest";
import {
  assertValidUpdateSaleInput,
  assertValidFullUpdateSaleInput,
  buildCancelledSaleCashUpdate,
  buildFullSaleUpdateData,
  buildSaleUpdateData,
} from "./update-sale";

describe("update sale domain", () => {
  it("requires at least one field to update", () => {
    expect(() =>
      assertValidUpdateSaleInput({
        id: "sale-1",
      }),
    ).toThrow("No hay campos para actualizar");
  });

  it("builds cancellation-aware update data", () => {
    const now = new Date("2026-04-24T10:00:00.000Z");
    const result = buildSaleUpdateData(
      {
        id: "sale-1",
        status: "completada",
        installationStatus: "sin_instalacion",
        installationAssignedAt: null,
        total: 100,
        date: new Date("2026-04-24T00:00:00.000Z"),
      },
      {
        id: "sale-1",
        installerId: "installer-1",
        installationStatus: "in-progress",
        status: "cancelada",
      },
      now,
    );

    expect(result).toEqual({
      updateData: {
        installerId: "installer-1",
        installationStatus: "in-progress",
        installationAssignedAt: now,
        status: "cancelada",
        cancelledAt: now,
      },
      shouldCancel: true,
    });
  });

  it("builds the cash update for a cancelled sale refund", () => {
    const { cashUpdate, refundMethod, allocation } =
      buildCancelledSaleCashUpdate({
        metadata: {},
        saleId: "sale-1",
        clientName: "Ada",
        total: 100,
        originalDate: new Date("2026-04-24T00:00:00.000Z"),
        paymentMethod: "qr",
        timestamp: "2026-04-24T12:00:00.000Z",
      });

    expect(cashUpdate).toMatchObject({
      cashExpenses: { increment: 100 },
      qrIncome: { decrement: 100 },
      metadata: {
        refunds: [
          expect.objectContaining({
            saleId: "sale-1",
            clientName: "Ada",
            amount: 100,
            paymentMethod: "qr",
            refundMethod: "efectivo",
          }),
        ],
      },
    });
    expect(cashUpdate as Record<string, unknown>).not.toHaveProperty(
      "cashIncome",
    );
    expect(refundMethod).toBe("efectivo");
    expect(allocation).toEqual({ qr: 100 });
  });

  it("reverts proportional amounts for split payments", () => {
    const { cashUpdate, allocation } = buildCancelledSaleCashUpdate({
      metadata: {},
      saleId: "sale-2",
      clientName: "Bob",
      total: 100,
      originalDate: new Date("2026-04-24T00:00:00.000Z"),
      paymentMethod: "mixto",
      payments: [
        { method: "efectivo", amount: 60 },
        { method: "qr", amount: 40 },
      ],
      timestamp: "2026-04-24T12:00:00.000Z",
    });

    expect(cashUpdate).toMatchObject({
      cashExpenses: { increment: 100 },
      cashIncome: { decrement: 60 },
      qrIncome: { decrement: 40 },
    });
    expect(allocation).toEqual({ efectivo: 60, qr: 40 });
  });

  it("honors refundMethod selection", () => {
    const { cashUpdate, refundMethod } = buildCancelledSaleCashUpdate({
      metadata: {},
      saleId: "sale-3",
      clientName: "Carol",
      total: 50,
      originalDate: new Date("2026-04-24T00:00:00.000Z"),
      paymentMethod: "efectivo",
      refundMethod: "transferencia",
      timestamp: "2026-04-24T12:00:00.000Z",
    });

    expect(cashUpdate).toMatchObject({
      cashExpenses: { increment: 50 },
      cashIncome: { decrement: 50 },
    });
    expect(refundMethod).toBe("transferencia");
    expect((cashUpdate as Record<string, unknown>).metadata).toBeDefined();
  });
});

describe("full update sale domain", () => {
  const baseInput = {
    id: "sale-1",
    clientId: "client-1",
    clientName: "Juan Perez",
    items: [{ productId: "product-1", quantity: 2, price: 10, subtotal: 20 }],
    total: 20,
    subtotal: 20,
    branchId: "branch-1",
    paymentMethod: "efectivo",
  };

  describe("buildFullSaleUpdateData", () => {
    it("resume como mixto y persiste los pagos divididos", () => {
      const result = buildFullSaleUpdateData({
        ...baseInput,
        payments: [
          { method: "efectivo", amount: 5 },
          { method: "qr", amount: 15 },
        ],
      });

      expect(result.updateData.paymentMethod).toBe("mixto");
      expect(result.updateData.payments).toEqual([
          { method: "efectivo", amount: 5 },
          { method: "qr", amount: 15 },
        ]);
    });

    it("mantiene el método único legacy sin payments", () => {
      const result = buildFullSaleUpdateData({
        ...baseInput,
        paymentMethod: "qr",
      });

      expect(result.updateData.paymentMethod).toBe("qr");
      expect(result.updateData.payments).toEqual([
        { method: "qr", amount: 20 },
      ]);
    });
  });

  it("rechaza un pago mixto sin el desglose por metodo", () => {
    expect(() =>
      buildFullSaleUpdateData({
        ...baseInput,
        paymentMethod: "mixto",
        payments: [{ method: "mixto", amount: 20 }],
      }),
    ).toThrow();
  });

  describe("assertValidFullUpdateSaleInput", () => {
    it("passes for valid input", () => {
      expect(() => assertValidFullUpdateSaleInput(baseInput)).not.toThrow();
    });

    it("throws when id is missing", () => {
      expect(() =>
        assertValidFullUpdateSaleInput({ ...baseInput, id: "" }),
      ).toThrow("Venta no encontrada");
    });

    it("throws when items is empty", () => {
      expect(() =>
        assertValidFullUpdateSaleInput({ ...baseInput, items: [] }),
      ).toThrow("La venta debe tener al menos un producto");
    });

    it("throws when total is null", () => {
      expect(() =>
        assertValidFullUpdateSaleInput({
          ...baseInput,
          total: null as unknown as number,
        }),
      ).toThrow("El total es requerido");
    });

    it("throws when branchId is missing", () => {
      expect(() =>
        assertValidFullUpdateSaleInput({ ...baseInput, branchId: "" }),
      ).toThrow("La sucursal es requerida");
    });
  });

  describe("buildFullSaleUpdateData", () => {
    it("maps all provided fields to updateData", () => {
      const input = {
        ...baseInput,
        clientPhone: "123456",
        clientAddress: "Calle 123",
        clientCi: "CI-001",
        total: 17,
        discount: 5,
        tax: 2,
        saleDetails: "Some details",
        notes: "  Entregar por la tarde  ",
        date: "2026-05-18T10:00:00.000Z",
      };
      const result = buildFullSaleUpdateData(input);

      expect(result.updateData).toEqual({
        clientId: "client-1",
        clientName: "Juan Perez",
        clientPhone: "123456",
        clientAddress: "Calle 123",
        clientCi: "CI-001",
        subtotal: 20,
        tax: 2,
        discount: 5,
        total: 17,
        paymentMethod: "efectivo",
        payments: [{ method: "efectivo", amount: 17 }],
        saleDetails: "Some details",
        notes: "Entregar por la tarde",
        date: new Date("2026-05-18T10:00:00.000Z"),
      });
    });

    it("permite limpiar la nota opcional", () => {
      const result = buildFullSaleUpdateData({
        ...baseInput,
        notes: "   ",
      });

      expect(result.updateData.notes).toBeNull();
    });

    it("converts date string to Date object", () => {
      const result = buildFullSaleUpdateData({
        ...baseInput,
        date: "2026-01-01T00:00:00.000Z",
      });
      expect(result.updateData.date).toEqual(
        new Date("2026-01-01T00:00:00.000Z"),
      );
    });

    it("sets date to null when date string is empty", () => {
      const result = buildFullSaleUpdateData({
        ...baseInput,
        date: "",
      });
      expect(result.updateData.date).toBeNull();
    });

    it("excludes status, sellerUserId, and branchId from updateData", () => {
      const result = buildFullSaleUpdateData(baseInput);
      expect(result.updateData).not.toHaveProperty("status");
      expect(result.updateData).not.toHaveProperty("sellerUserId");
      expect(result.updateData).not.toHaveProperty("branchId");
    });

    it("maps items to newItems array", () => {
      const result = buildFullSaleUpdateData(baseInput);
      expect(result.newItems).toEqual([
        {
          productId: "product-1",
          quantity: 2,
          price: 10,
          priceType: null,
          subtotal: 20,
          serialNumbers: [],
        },
      ]);
    });

    it("handles multiple items", () => {
      const input = {
        ...baseInput,
        items: [
          { productId: "p1", quantity: 1, price: 10, subtotal: 10 },
          { productId: "p2", quantity: 3, price: 5, subtotal: 15 },
        ],
        subtotal: 25,
        total: 25,
      };
      const result = buildFullSaleUpdateData(input);
      expect(result.newItems).toHaveLength(2);
      expect(result.newItems[1]).toEqual({
        productId: "p2",
        quantity: 3,
        price: 5,
        priceType: null,
        subtotal: 15,
        serialNumbers: [],
      });
    });
  });
});
