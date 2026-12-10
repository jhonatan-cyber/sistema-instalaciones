import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { SuggestedProductCard } from "@/components/store/suggested-product-card"
import type { Product } from "@/lib/types"

const { addItemMock, toastMock } = vi.hoisted(() => ({
  addItemMock: vi.fn(),
  toastMock: vi.fn(),
}))

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a>,
}))

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: toastMock }),
}))

vi.mock("@/lib/store/cart-store", () => ({
  useCartStore: (selector: (state: { addItem: typeof addItemMock }) => unknown) => selector({ addItem: addItemMock }),
}))

vi.mock("@/components/store/store-image", () => ({
  StoreImage: () => <div data-testid="store-image" />,
}))

const product: Product = {
  id: "related-1",
  name: "Fuente de alimentación",
  price: 180,
  stock: 2,
  image_url: "https://example.test/fuente.jpg",
  category: "Accesorios",
  description: null,
}

beforeEach(() => {
  addItemMock.mockReset()
  addItemMock.mockReturnValue(true)
  toastMock.mockReset()
})

describe("SuggestedProductCard", () => {
  it("usa la imagen de respaldo y permite añadir un producto relacionado", () => {
    render(<SuggestedProductCard product={product} />)

    expect(screen.getByTestId("store-image")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Agregar Fuente de alimentación al carrito" }))

    expect(addItemMock).toHaveBeenCalledWith(product)
    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({ title: "Agregado al carrito" }))
  })

  it("avisa cuando el carrito ya alcanzó el stock disponible", () => {
    addItemMock.mockReturnValue(false)
    render(<SuggestedProductCard product={product} />)
    fireEvent.click(screen.getByRole("button", { name: "Agregar Fuente de alimentación al carrito" }))

    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({ title: "Stock máximo alcanzado" }))
    expect(screen.queryByText("Agregado")).not.toBeInTheDocument()
  })
})