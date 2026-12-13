import { describe, expect, it } from "vitest";
import {
  calculateQuotePricing,
  getVolumeDiscountPercentage,
  validateQuoteCustomer,
} from "@/components/store/quote-generator-model";
import type { Product } from "@/lib/types";

const product = {
  id: "camera-1",
  name: "Cámara HD",
  description: null,
  price: 100,
  image_url: null,
  stock: 5,
  category: "Cámaras",
} as Product;

describe("quote-generator-model", () => {
  it("applies volume discount and installation cost at quantity boundaries", () => {
    expect(getVolumeDiscountPercentage(4)).toBe(0);
    expect(getVolumeDiscountPercentage(5)).toBe(5);
    expect(getVolumeDiscountPercentage(10)).toBe(10);
    expect(getVolumeDiscountPercentage(25)).toBe(15);
    expect(getVolumeDiscountPercentage(50)).toBe(20);

    const pricing = calculateQuotePricing([{ product, quantity: 5 }], true);

    expect(pricing).toEqual({
      subtotal: 500,
      discountPercentage: 5,
      discountAmount: 25,
      installationCost: 400,
      total: 875,
    });
  });

  it("omits installation when the customer does not request it", () => {
    expect(calculateQuotePricing([{ product, quantity: 1 }], false)).toEqual({
      subtotal: 100,
      discountPercentage: 0,
      discountAmount: 0,
      installationCost: 0,
      total: 100,
    });
  });

  it("validates required customer fields and address length", () => {
    expect(validateQuoteCustomer({ name: "", email: "", address: "" })).toEqual(
      {
        name: "El nombre es requerido",
        email: "El email es requerido",
        address: "La dirección es requerida",
      },
    );
    expect(
      validateQuoteCustomer({
        name: "Ada",
        email: "ada@example.com",
        address: "Calle 1",
      }),
    ).toEqual({
      address: "La dirección debe tener al menos 10 caracteres",
    });
  });
});
