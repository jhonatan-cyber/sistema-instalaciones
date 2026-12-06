import { describe, expect, it } from "vitest";
import {
  assertValidCreateProductInput,
  assertValidUpdateProductInput,
} from "./product";

describe("server product validation", () => {
  const valid = { name: "Producto", categoryId: "category", salePrice: 100 };
  it("accepts a valid product and partial updates", () => {
    expect(() => assertValidCreateProductInput(valid)).not.toThrow();
    expect(() =>
      assertValidUpdateProductInput({ salePrice: 120 }),
    ).not.toThrow();
  });
  it.each([-1, Infinity, NaN])(
    "rejects invalid prices %s in creation and updates",
    (salePrice) => {
      expect(() =>
        assertValidCreateProductInput({ ...valid, salePrice }),
      ).toThrow();
      expect(() => assertValidUpdateProductInput({ salePrice })).toThrow();
    },
  );
  it.each([-1, 1.5, 2147483648])("rejects invalid stock %s", (stock) => {
    expect(() => assertValidCreateProductInput({ ...valid, stock })).toThrow();
    expect(() => assertValidUpdateProductInput({ stock })).toThrow();
  });
  it("rejects invalid arrival dates and negative purchase prices", () => {
    expect(() =>
      assertValidUpdateProductInput({ nextArrivalDate: "not a date" }),
    ).toThrow();
    expect(() =>
      assertValidUpdateProductInput({ purchasePrice: -10 }),
    ).toThrow();
  });
});
