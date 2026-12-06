import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProductPriceChoices } from "./product-price-choices";

describe("product price choices", () => {
  it("marks the current price and clears the selection for a custom price", () => {
    const product = { salePrice: 100, customerPrice: 150 };
    const { rerender } = render(<ProductPriceChoices product={product} selectedPrice={100} onSelect={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Instalador/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Cliente/ })).toHaveAttribute("aria-pressed", "false");
    rerender(<ProductPriceChoices product={product} selectedPrice={150} onSelect={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Cliente/ })).toHaveAttribute("aria-pressed", "true");
    rerender(<ProductPriceChoices product={product} selectedPrice={125} onSelect={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Instalador/ })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: /Cliente/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("selects either the installer or customer price", () => {
    const onSelect = vi.fn();
    render(
      <ProductPriceChoices
        product={{ salePrice: 100, customerPrice: 150 }}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Instalador/ }));
    expect(onSelect).toHaveBeenLastCalledWith(100, "installer");
    fireEvent.click(screen.getByRole("button", { name: /Cliente/ }));
    expect(onSelect).toHaveBeenLastCalledWith(150, "customer");
  });
});
