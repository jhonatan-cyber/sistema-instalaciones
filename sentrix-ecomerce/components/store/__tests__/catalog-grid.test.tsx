import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { CatalogGrid, CATALOG_PAGE_SIZE } from "@/components/store/catalog-grid"
import type { Product } from "@/lib/types"

const push = vi.fn()
let pageParam: string | null = null

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => ({
    get: (key: string) => (key === "page" ? pageParam : key === "sort" ? null : null),
    toString: () => (pageParam ? `page=${pageParam}` : ""),
  }),
}))

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a>,
}))

vi.mock("@/components/store/product-card", () => ({
  ProductCard: ({ product }: { product: Product }) => <div data-testid="card">{product.name}</div>,
}))

vi.mock("@/components/store/product-slider", () => ({
  ProductSlider: () => <div data-testid="slider" />,
}))

function makeProducts(n: number): Product[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Producto ${i + 1}`,
    price: 100 + i,
    stock: 5,
    image_url: null,
    category: "Cámaras",
    description: null,
  }))
}

beforeEach(() => {
  push.mockClear()
  pageParam = null
})

describe("CatalogGrid pagination", () => {
  it(`renderiza solo ${CATALOG_PAGE_SIZE} tarjetas en la primera página`, () => {
    render(<CatalogGrid products={makeProducts(50)} grouped={false} />)
    expect(screen.getAllByTestId("card")).toHaveLength(CATALOG_PAGE_SIZE)
    expect(screen.getByText(/Mostrando/)).toBeInTheDocument()
  })

  it("no muestra paginación cuando todo cabe en una página", () => {
    render(<CatalogGrid products={makeProducts(10)} grouped={false} />)
    expect(screen.getAllByTestId("card")).toHaveLength(10)
    expect(screen.queryByLabelText("Paginación del catálogo")).not.toBeInTheDocument()
  })

  it("respeta ?page=2 desde la URL", () => {
    pageParam = "2"
    render(<CatalogGrid products={makeProducts(50)} grouped={false} />)
    const cards = screen.getAllByTestId("card")
    expect(cards).toHaveLength(CATALOG_PAGE_SIZE)
    expect(cards[0]).toHaveTextContent("Producto 25")
  })

  it("navega a la página 2 con ?page= preservando filtros", () => {
    render(<CatalogGrid products={makeProducts(50)} grouped={false} />)
    fireEvent.click(screen.getByLabelText("Ir a página 2"))
    expect(push).toHaveBeenCalledWith(expect.stringContaining("page=2"), { scroll: false })
  })

  it("usa basePath para paginar fuera de /catalog", () => {
    render(<CatalogGrid products={makeProducts(50)} grouped={false} basePath="/new-arrivals" />)
    fireEvent.click(screen.getByLabelText("Ir a página 2"))
    expect(push).toHaveBeenCalledWith("/new-arrivals?page=2", { scroll: false })
  })

  it("combina categoría, marca, precio y disponibilidad como filtros facetados", () => {
    const products = makeProducts(2)
    products[0] = {
      ...products[0]!,
      category: "Cámaras",
      brand: "Acme",
      brandId: "acme",
      price: 500,
      stock: 4,
      onSale: true,
    }
    products[1] = {
      ...products[1]!,
      category: "Grabadores",
      brand: "Beta",
      brandId: "beta",
      price: 900,
      stock: 0,
    }

    render(<CatalogGrid products={products} grouped={false} />)

    fireEvent.change(screen.getByLabelText("Filtrar por categoría"), { target: { value: "Cámaras" } })
    fireEvent.change(screen.getByLabelText("Filtrar por marca"), { target: { value: "acme" } })
    fireEvent.change(screen.getByLabelText("Precio máximo"), { target: { value: "600" } })
    fireEvent.click(screen.getByLabelText("Solo productos en stock"))
    fireEvent.click(screen.getByLabelText("Solo productos en oferta"))

    expect(screen.getByText("Producto 1")).toBeInTheDocument()
    expect(screen.queryByText("Producto 2")).not.toBeInTheDocument()
    expect(screen.getByText("5 filtros aplicados")).toBeInTheDocument()
  })

  it("limpia todas las facetas activas", () => {
    render(<CatalogGrid products={makeProducts(2)} grouped={false} />)
    fireEvent.click(screen.getByLabelText("Solo productos en stock"))
    fireEvent.click(screen.getByText("Limpiar filtros"))

    expect(screen.getByText("Producto 1")).toBeInTheDocument()
    expect(screen.getByText("Producto 2")).toBeInTheDocument()
    expect(screen.getByText("Filtra por categoría, marca, precio y disponibilidad")).toBeInTheDocument()
  })

  it("muestra un estado vacío y permite recuperar los productos", () => {
    render(<CatalogGrid products={makeProducts(2)} grouped={false} />)
    fireEvent.change(screen.getByLabelText("Precio máximo"), { target: { value: "0" } })

    expect(screen.getByRole("status")).toHaveTextContent("No encontramos productos con estos criterios.")
    fireEvent.click(screen.getByText("Limpiar filtros"))
    expect(screen.getAllByTestId("card")).toHaveLength(2)
  })
})
