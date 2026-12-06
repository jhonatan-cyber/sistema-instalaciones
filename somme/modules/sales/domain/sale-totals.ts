import Decimal from "decimal.js";
import { SalesDomainError } from "./errors";

type SaleAmounts = {
  items?: Array<{
    quantity?: number | string | null;
    price?: number | string | null;
    priceType?: string | null;
  }> | null;
  subtotal?: number | null;
  tax?: number | null;
  discount?: number | null;
  total?: number | null;
};

export function validateSaleAmounts(input: SaleAmounts) {
  const decimal = (value: unknown, label: string) => {
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < 0 ||
      value > 9999999999.99
    ) {
      throw new SalesDomainError(`${label} inválido`, 400);
    }
    return new Decimal(value).toDecimalPlaces(2);
  };
  const subtotal = (input.items ?? []).reduce((sum, item) => {
    if (item.priceType != null && !["installer", "customer", "custom"].includes(item.priceType)) {
      throw new SalesDomainError("Tipo de precio inválido", 400);
    }
    const quantity = Number(item.quantity);
    const price = Number(item.price);
    if (
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > 2147483647 ||
      item.price === undefined ||
      item.price === null ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      throw new SalesDomainError("Cantidad o precio de producto inválido", 400);
    }
    if (!new Decimal(price).equals(new Decimal(price).toDecimalPlaces(2)))
      throw new SalesDomainError(
        "El precio debe tener como máximo dos decimales",
        400,
      );
    return sum.add(decimal(price, "Precio").mul(quantity).toDecimalPlaces(2));
  }, new Decimal(0));
  const tax = decimal(input.tax ?? 0, "Impuesto");
  const discount = decimal(input.discount ?? 0, "Descuento");
  const total = subtotal.add(tax).sub(discount);
  if (total.isNegative())
    throw new SalesDomainError(
      "El descuento supera el importe de la venta",
      400,
    );
  decimal(subtotal.toNumber(), "Subtotal");
  decimal(total.toNumber(), "Total");
  for (const [label, provided, calculated] of [
    ["Subtotal", input.subtotal, subtotal],
    ["Total", input.total, total],
  ] as const) {
    if (
      provided !== undefined &&
      provided !== null &&
      !decimal(provided, label).equals(calculated)
    ) {
      throw new SalesDomainError(
        `${label} no coincide con los productos de la venta`,
        400,
      );
    }
  }
  return {
    subtotal: subtotal.toNumber(),
    tax: tax.toNumber(),
    discount: discount.toNumber(),
    total: total.toNumber(),
  };
}
