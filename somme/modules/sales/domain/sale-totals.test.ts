import { describe, expect, it } from "vitest";
import { validateSaleAmounts } from "./sale-totals";
import { assertValidCreateSaleInput } from "./create-sale";

describe("sale amount integrity", () => {
  const sale = {
    date: "2026-10-14",
    clientName: "Test",
    sellerUserId: "seller",
    branchId: "branch",
    items: [{ productId: "product", quantity: 2, price: 100 }],
    subtotal: 200,
    tax: 0,
    discount: 0,
    total: 200,
  };
  it("rejects the audit case: goods worth 200 with total 1", () => {
    expect(() =>
      assertValidCreateSaleInput({ ...sale, subtotal: 1, total: 1 }),
    ).toThrow(/Subtotal/);
  });
  it("rejects an underpaid completed sale", () => {
    expect(() =>
      assertValidCreateSaleInput({
        ...sale,
        payments: [{ method: "efectivo", amount: 0.01 }],
      }),
    ).toThrow(/pagos/);
  });
  it("does not allow recording payments on a zero-total sale", () => {
    expect(() =>
      assertValidCreateSaleInput({
        ...sale,
        discount: 200,
        total: 0,
        payments: [{ method: "efectivo", amount: 1 }],
      }),
    ).toThrow(/sin importe/);
  });
  it("calculates in decimal currency rather than floating point", () => {
    expect(
      validateSaleAmounts({
        items: [{ quantity: 3, price: 0.1 }],
        subtotal: 0.3,
        tax: 0.05,
        discount: 0.01,
        total: 0.34,
      }),
    ).toEqual({ subtotal: 0.3, tax: 0.05, discount: 0.01, total: 0.34 });
  });
  it.each([-1, Infinity, NaN])("rejects invalid tax %s", (tax) => {
    expect(() => validateSaleAmounts({ ...sale, tax })).toThrow();
  });
  it("rejects fractional quantity, excessive discount and fractional cents", () => {
    expect(() =>
      validateSaleAmounts({ ...sale, items: [{ quantity: 1.5, price: 100 }] }),
    ).toThrow();
    expect(() => validateSaleAmounts({ ...sale, discount: 201 })).toThrow(
      /descuento/,
    );
    expect(() =>
      validateSaleAmounts({ items: [{ quantity: 2, price: 0.005 }] }),
    ).toThrow(/decimales/);
  });
});
