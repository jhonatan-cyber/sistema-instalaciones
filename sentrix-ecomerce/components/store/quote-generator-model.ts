import type { Product, QuoteRequest } from "@/lib/types";

export interface QuoteItem {
  product: Product;
  quantity: number;
  notes?: string;
}

export const PRODUCT_PAGE_SIZE = 8;

export const VOLUME_DISCOUNTS = [
  { min: 1, max: 4, discount: 0 },
  { min: 5, max: 9, discount: 5 },
  { min: 10, max: 24, discount: 10 },
  { min: 25, max: 49, discount: 15 },
  { min: 50, max: Infinity, discount: 20 },
];

export function getPrimaryImage(product: Product) {
  return [product.image_url, ...(product.images ?? [])].find(Boolean) ?? null;
}

export function formatVolumeRange(min: number, max: number) {
  if (max === Infinity) return `${min}+ unidades`;
  return `${min}-${max} unidades`;
}

export function getVolumeDiscountPercentage(totalQuantity: number) {
  return (
    VOLUME_DISCOUNTS.find(
      ({ min, max }) => totalQuantity >= min && totalQuantity <= max,
    )?.discount ?? 0
  );
}

export function calculateQuotePricing(
  quoteItems: QuoteItem[],
  installationRequired: boolean,
) {
  const totalQuantity = quoteItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const subtotal = quoteItems.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0,
  );
  const discountPercentage = getVolumeDiscountPercentage(totalQuantity);
  const discountAmount = subtotal * (discountPercentage / 100);
  const installationCost = installationRequired ? 150 + totalQuantity * 50 : 0;

  return {
    subtotal,
    discountPercentage,
    discountAmount,
    installationCost,
    total: subtotal - discountAmount + installationCost,
  };
}

export function validateQuoteCustomer(
  customer: Pick<QuoteRequest["customer"], "name" | "email" | "address">,
) {
  const errors: Record<string, string> = {};

  if (!customer.name.trim()) {
    errors.name = "El nombre es requerido";
  }

  if (!customer.email?.trim()) {
    errors.email = "El email es requerido";
  }

  if (!customer.address.trim()) {
    errors.address = "La dirección es requerida";
  } else if (customer.address.trim().length < 10) {
    errors.address = "La dirección debe tener al menos 10 caracteres";
  } else if (customer.address.trim().length > 500) {
    errors.address = "La dirección no puede exceder 500 caracteres";
  }

  return errors;
}
