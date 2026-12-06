import { describe, expect, it } from "vitest";
import { calculateCustomerPrice, withProductPrices } from "./product-pricing";

describe("product pricing", () => {
  it("keeps the existing installer price and calculates both tiers", () => {
    expect(withProductPrices({ salePrice: 100 }, 1.2)).toEqual({
      salePrice: 100,
      installerPrice: 100,
      customerPrice: 120,
    });
    expect(withProductPrices({ salePrice: 100 }, 1.5).customerPrice).toBe(150);
  });
  it("rounds monetary values to two decimals using decimal arithmetic", () => {
    expect(calculateCustomerPrice(10.05, 1.1)).toBe(11.06);
    expect(calculateCustomerPrice(0, 1.2)).toBe(0);
    expect(calculateCustomerPrice(99.99, 1.2)).toBe(119.99);
  });
  it("updates grouped branch prices with the same multiplier", () => {
    const result = withProductPrices(
      { salePrice: 100, branchProducts: [{ salePrice: 80 }] },
      1.5,
    );
    expect(result.branchProducts?.[0]).toMatchObject({
      installerPrice: 80,
      customerPrice: 120,
    });
  });
});
