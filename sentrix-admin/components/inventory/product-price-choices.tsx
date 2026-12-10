"use client";

import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format-utils";

export type ProductPriceType = "installer" | "customer";

export function ProductPriceChoices({
  product,
  selectedPrice,
  onSelect,
}: {
  product?: { salePrice: number; customerPrice?: number } | null;
  selectedPrice?: number;
  onSelect: (price: number, priceType: ProductPriceType) => void;
}) {
  if (!product || product.customerPrice === undefined) return null;
  return (
    <div className="flex flex-wrap gap-1">
      <Button
        type="button"
        variant={selectedPrice === product.salePrice ? "default" : "outline"}
        aria-pressed={selectedPrice === product.salePrice}
        size="sm"
        onClick={() => onSelect(product.salePrice, "installer")}
      >
        Instalador {formatCurrency(product.salePrice)}
      </Button>
      <Button
        type="button"
        variant={selectedPrice === product.customerPrice ? "default" : "outline"}
        aria-pressed={selectedPrice === product.customerPrice}
        size="sm"
        onClick={() => onSelect(product.customerPrice!, "customer")}
      >
        Cliente {formatCurrency(product.customerPrice)}
      </Button>
    </div>
  );
}
