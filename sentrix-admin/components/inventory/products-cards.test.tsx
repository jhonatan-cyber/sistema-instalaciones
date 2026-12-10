import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import type { Product } from "@/lib/types"
import { ProductsCards } from "./products-cards"

vi.mock("./product-card", () => ({
  ProductCard: ({ product, onViewKardex }: { product: Product; onViewKardex?: (product: Product) => void }) => (
    <button type="button" onClick={() => onViewKardex?.(product)}>
      Kardex de {product.name}
    </button>
  ),
}))

describe("ProductsCards", () => {
  it("preserves Kardex access in card and mobile layouts", () => {
    const product = { id: "product-1", name: "Grabador" } as Product
    const onViewKardex = vi.fn()

    render(<ProductsCards products={[product]} onViewKardex={onViewKardex} />)
    fireEvent.click(screen.getByRole("button", { name: "Kardex de Grabador" }))

    expect(onViewKardex).toHaveBeenCalledWith(product)
  })
})
