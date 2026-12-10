import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { HeroSection } from "@/components/store/home/hero-section"
import type { Category, Product } from "@/lib/types"

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a>,
}))

vi.mock("@/components/store/product-card", () => ({
  ProductCard: ({ product, priority }: { product: Product; priority?: boolean }) => (
    <article data-priority={priority ? "eager" : "lazy"}>{product.name}</article>
  ),
}))

const products: Product[] = Array.from({ length: 8 }, (_, index) => ({
  id: `product-${index}`,
  name: `Product ${index + 1}`,
  description: null,
  price: 100 + index,
  image_url: null,
  stock: index % 2 === 0 ? 0 : 4,
  category: index < 6 ? "Cámaras" : "Accesorios",
}))

const cameras: Category = {
  id: "cameras",
  name: "Cámaras",
  icon: null,
  description: null,
  active: true,
}

describe("HeroSection", () => {
  it("does not claim a partial category count for the general product list", () => {
    render(
      <HeroSection
        selectedCategory={null}
        categories={[cameras]}
        products={products}
      />,
    )

    expect(screen.getByRole("heading", { name: "Productos del catálogo" })).toBeInTheDocument()
    expect(screen.queryByText("6 productos disponibles")).not.toBeInTheDocument()
    expect(screen.queryByText("8 productos disponibles")).not.toBeInTheDocument()
    expect(screen.getAllByRole("article")).toHaveLength(8)
    expect(screen.getByText("Product 1").closest("article")).toHaveAttribute("data-priority", "eager")
    expect(screen.getByText("Product 4").closest("article")).toHaveAttribute("data-priority", "eager")
    expect(screen.getByText("Product 5").closest("article")).toHaveAttribute("data-priority", "lazy")
    expect(screen.queryByRole("link", { name: /Ver catálogo completo/ })).not.toBeInTheDocument()
  })

  it("uses the selected category without claiming a partial count", () => {
    render(
      <HeroSection
        selectedCategory={cameras}
        categories={[cameras]}
        products={products.slice(0, 6)}
      />,
    )

    expect(screen.getByRole("heading", { name: "Cámaras" })).toBeInTheDocument()
    expect(screen.queryByText(/productos en esta categoría/)).not.toBeInTheDocument()
  })

  it("renders the category sidebar alongside the product list", () => {
    render(
      <HeroSection
        selectedCategory={null}
        categories={[cameras]}
        products={products}
      />,
    )

    const sidebar = screen.getByPlaceholderText("Buscar categoría...").closest("[data-tour='categories-sidebar']")
    const layout = sidebar?.parentElement?.parentElement

    expect(sidebar).toBeInTheDocument()
    expect(sidebar).toHaveClass("sticky", "top-[7.5rem]", "h-full", "max-h-[calc(100vh-7.5rem)]")
    expect(layout).toHaveClass("xl:grid-cols-[260px_minmax(0,1fr)]")
    expect(layout).toHaveClass("xl:items-stretch")
    expect(layout?.firstElementChild).toHaveClass("hidden", "xl:block", "xl:h-full")
    expect(layout?.firstElementChild?.querySelector("[data-tour='categories-sidebar']")).toBeInTheDocument()
    expect(layout?.lastElementChild?.querySelector("h2")).toHaveTextContent("Productos del catálogo")
    expect(screen.getByRole("heading", { name: "Productos del catálogo" }).closest("[data-tour='hero-product']"))
      .not.toHaveClass("overflow-hidden")
  })
})