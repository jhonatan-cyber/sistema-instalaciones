import { describe, it, expect, vi, beforeEach } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { CartButton } from "@/components/store/cart-button"
import { useCartStore } from "@/lib/store/cart-store"

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a>,
}))

vi.mock("next/image", () => ({
  default: (props: any) => (
    <span
      data-testid="next-image"
      data-src={props.src}
      role={props.alt ? "img" : undefined}
      aria-label={props.alt || undefined}
    />
  ),
}))

vi.mock("embla-carousel-react", () => ({
  default: () => [vi.fn(), { on: vi.fn(), off: vi.fn() }],
}))

vi.mock("@/components/store/store-image", () => ({
  StoreImage: () => <div data-testid="store-image" />,
}))

beforeEach(() => {
  useCartStore.setState({ items: [] })
})

describe("CartButton", () => {
  it("renders cart button", () => {
    render(<CartButton />)
    expect(screen.getByText("Carrito")).toBeInTheDocument()
  })

  it("shows empty cart message when no items", () => {
    render(<CartButton />)
    fireEvent.click(screen.getByRole("button", { name: "Abrir carrito" }))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("Tu carrito está vacío")).toBeInTheDocument()
  })

  it("does not show badge when cart is empty", () => {
    render(<CartButton />)
    expect(screen.queryByText("0")).not.toBeInTheDocument()
  })

  it("shows item count badge when items exist", () => {
    useCartStore.getState().addItem({
      id: "p1", name: "Test", price: 100, stock: 10, image_url: null, category: "Test", description: null,
    })
    render(<CartButton />)
    expect(screen.getByText("1")).toBeInTheDocument()
  })

  it("shows editable quantities and checkout in the cart drawer", () => {
    useCartStore.getState().addItem({
      id: "p1", name: "Cámara de prueba", price: 100, stock: 10, image_url: null, category: "Cámaras", description: null,
    })
    render(<CartButton />)

    fireEvent.click(screen.getByRole("button", { name: "Abrir carrito (1)" }))

    expect(screen.getByText("Cámara de prueba")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Continuar al pago" })).toHaveAttribute("href", "/checkout")
    fireEvent.click(screen.getByRole("button", { name: "Sumar una unidad de Cámara de prueba" }))
    expect(screen.getByRole("dialog").querySelector('[aria-live="polite"]')).toHaveTextContent("2")
  })
})
