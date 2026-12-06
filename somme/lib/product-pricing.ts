import { Prisma } from "@prisma/client";

export const DEFAULT_CUSTOMER_PRICE_MULTIPLIER = 1.2;
export function applyCustomerPrices<
  T extends { price: number; originalPrice: number | null },
>(product: T, multiplier: number): T {
  return {
    ...product,
    price: calculateCustomerPrice(product.price, multiplier),
    originalPrice:
      product.originalPrice === null
        ? null
        : calculateCustomerPrice(product.originalPrice, multiplier),
  };
}

export function calculateCustomerPrice(
  installerPrice: number,
  multiplier: number,
) {
  return new Prisma.Decimal(installerPrice)
    .mul(multiplier)
    .toDecimalPlaces(2)
    .toNumber();
}

type PriceSource = { salePrice: number; branchProducts?: PriceSource[] };

export function withProductPrices<T extends PriceSource>(
  product: T,
  multiplier: number,
): T & { installerPrice: number; customerPrice: number } {
  return {
    ...product,
    installerPrice: product.salePrice,
    customerPrice: calculateCustomerPrice(product.salePrice, multiplier),
    ...(product.branchProducts
      ? {
          branchProducts: product.branchProducts.map((item) =>
            withProductPrices(item, multiplier),
          ),
        }
      : {}),
  };
}
